"""Defensive tests for the worker admission limit and Office file classification."""
import json
from pathlib import Path
import socket
import socketserver
import sys
import tempfile
import threading
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'private'))
from worker import validate_office
from worker_service import WorkerServer


class BlockingFixture(socketserver.StreamRequestHandler):
    def handle(self):
        self.wfile.write(b'ready\n')
        self.rfile.readline()
        self.wfile.write(b'finished\n')


with tempfile.TemporaryDirectory() as tmp:
    socket_path = str(Path(tmp) / 'worker.sock')
    with WorkerServer(socket_path, BlockingFixture) as server:
        listener = threading.Thread(target=server.serve_forever)
        listener.start()
        try:
            def connect():
                client = socket.socket(socket.AF_UNIX)
                client.settimeout(3)
                client.connect(socket_path)
                return client

            with connect() as first, connect() as second:
                for client in (first, second):
                    assert client.recv(1024) == b'ready\n'
                with connect() as third:
                    assert json.loads(third.recv(1024))['busy'] is True
                for client in (first, second):
                    client.sendall(b'done\n')
                    assert client.recv(1024) == b'finished\n'
        finally:
            server.shutdown()
            listener.join()

    document = Path(tmp) / 'fixture.docx'
    with zipfile.ZipFile(document, 'w') as archive:
        archive.writestr('fixture.txt', 'A ZIP with no Office content')
    try:
        validate_office(document)
    except ValueError as error:
        assert str(error) == 'Incorrect document format'
    else:
        raise AssertionError('A generic ZIP was accepted as an Office document')

print('PASS: two-worker admission cap, clean job completion, generic ZIP rejected as Office document')
