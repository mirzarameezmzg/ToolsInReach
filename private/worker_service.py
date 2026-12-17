"""Local Unix socket transport for an isolated, bounded worker container."""
import json
import os
from pathlib import Path
import re
import shutil
import socketserver
import stat
import subprocess
import sys
import tempfile
import threading

MAX_UPLOAD = 25 * 1024**2
MAX_OUTPUT = 100 * 1024**2


class JobHandler(socketserver.StreamRequestHandler):
    timeout = 15

    def send(self, message):
        self.wfile.write(json.dumps(message).encode() + b'\n')

    def handle(self):
        try:
            self.run_job()
        except (ValueError, KeyError, TypeError):
            self.send({'ok': False, 'error': 'Invalid job'})
        except OSError:
            # A disconnected caller can leave a partial upload.
            return

    def run_job(self):
        request = json.loads(self.rfile.readline(5 * 1024**2))
        files = request['files']
        if not isinstance(files, dict) or len(files) > 20:
            raise ValueError('Invalid file list')
        for name, size in files.items():
            if not re.fullmatch(r'input-\d+\.[a-z0-9]{1,8}', name):
                raise ValueError('Invalid filename')
            if type(size) is not int or not 0 < size <= MAX_UPLOAD:
                raise ValueError('Invalid file size')
        if sum(files.values()) > 2 * MAX_UPLOAD:
            raise ValueError('Upload too large')

        with tempfile.TemporaryDirectory(prefix='toolshub-') as tmp:
            directory = Path(tmp)
            for name, size in files.items():
                with (directory / name).open('wb') as output:
                    remaining = size
                    while remaining:
                        chunk = self.rfile.read(min(remaining, 65536))
                        if not chunk:
                            raise ValueError('Incomplete upload')
                        output.write(chunk)
                        remaining -= len(chunk)
            job = directory / 'job.json'
            job.write_text(json.dumps({
                'dir': tmp, 'id': request['id'], 'values': request['values'],
                'files': list(files),
            }), encoding='utf-8')
            with tempfile.TemporaryFile() as response:
                child = subprocess.run(
                    [sys.executable, str(Path(__file__).with_name('worker.py')), str(job)],
                    cwd=directory, stdin=subprocess.DEVNULL, stdout=response,
                    stderr=subprocess.DEVNULL, timeout=165, check=False,
                    env={'PATH': os.defpath, 'HOME': tmp, 'TMPDIR': tmp, 'LANG': 'C.UTF-8'},
                )
                if child.returncode == 124:
                    self.send({'ok': False, 'timeout': True, 'error': 'Job exceeded time limit'})
                    return
                response.seek(0)
                reply = json.loads(response.read(8192))
            if reply.get('ok') is not True or child.returncode:
                self.send({'ok': False, 'error': str(reply.get('error', 'Processing failed'))[:300]})
                return
            name = reply['file']
            if not re.fullmatch(r'result\.[a-z0-9]{1,8}', name):
                raise ValueError('Invalid output name')
            fd = os.open(directory / name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
            with os.fdopen(fd, 'rb') as output:
                info = os.fstat(output.fileno())
                if not stat.S_ISREG(info.st_mode) or info.st_size > MAX_OUTPUT:
                    raise ValueError('Invalid output')
                self.send({'ok': True, 'file': name, 'size': info.st_size})
                shutil.copyfileobj(output, self.wfile, 65536)


class WorkerServer(socketserver.ThreadingMixIn, socketserver.UnixStreamServer):
    daemon_threads = True
    slots = threading.BoundedSemaphore(2)

    def process_request(self, request, address):
        if not self.slots.acquire(blocking=False):
            request.sendall(b'{"ok":false,"busy":true,"error":"Server busy; retry shortly"}\n')
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, address)
        except Exception:
            self.slots.release()
            raise

    def process_request_thread(self, request, address):
        try:
            super().process_request_thread(request, address)
        finally:
            self.slots.release()


if __name__ == '__main__':
    path = Path(sys.argv[1])
    path.unlink(missing_ok=True)
    os.umask(0o077)
    with WorkerServer(str(path), JobHandler) as server:
        server.serve_forever()
