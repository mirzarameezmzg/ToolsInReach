"""Trusted fixture HTTPS, isolated upload processing, IP quotas and parallel reads."""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, build_opener, HTTPSHandler, HTTPCookieProcessor
import base64
import json
import os
import re
import ssl
import time

BASE = 'https://localhost:8443/'
TLS = ssl.create_default_context(cafile=str(Path(os.environ['STAGING_CERT_DIR']) / 'cert.pem'))
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAMAAAAECAIAAADETxJQAAAAF0lEQVR4nGNkYPjPwMDAwMDAxAAD2FgAJaMBBwaCLxIAAAAASUVORK5CYII=')


def request(client, path, **kwargs):
    try:
        with client.open(Request(BASE+path, **kwargs), timeout=30) as response:
            return response.status, response.headers, response.read()
    except HTTPError as response:
        with response:
            return response.code, response.headers, response.read()


def upload(client, token, contents):
    # Standard multipart body with generated image bytes; the MIME header is deliberately
    # identical for the valid image and the plain-text negative fixture.
    boundary = 'toolsinreach-fixture'
    fields = {'id': 'image-resize', 'csrf': token, 'a': '2', 'b': '3'}
    parts = []
    for key, value in fields.items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode())
    parts.extend([
        f'--{boundary}\r\nContent-Disposition: form-data; name="files[]"; filename="fixture.png"\r\nContent-Type: image/png\r\n\r\n'.encode(),
        contents, f'\r\n--{boundary}--\r\n'.encode(),
    ])
    return request(client, 'process.php', data=b''.join(parts),
                   headers={'Content-Type': f'multipart/form-data; boundary={boundary}'})


def session():
    client = build_opener(HTTPSHandler(context=TLS), HTTPCookieProcessor())
    status, headers, content = request(client, '?tool=image-resize')
    assert status == 200
    cookie = headers['Set-Cookie'].lower()
    assert all(attr in cookie for attr in ('secure', 'httponly', 'samesite=strict'))
    assert headers['Strict-Transport-Security']
    return client, re.search(rb'name="csrf" value="([a-f0-9]+)"', content)[1].decode()


def read(index):
    client = build_opener(HTTPSHandler(context=TLS))
    start = time.perf_counter()
    status, _, _ = request(client, ('', '?tool=word-counter', 'offline.html', 'health.php')[index % 4])
    return status, time.perf_counter() - start


client, token = session()
assert request(client, 'private/catalog.json')[0] == 404
status, headers, image = upload(client, token, PNG)
assert status == 200, (status, image)
assert headers['Cache-Control'] == 'no-store'
assert image[:8] == PNG[:8] and int.from_bytes(image[16:20], 'big') == 2 and int.from_bytes(image[20:24], 'big') == 3
assert upload(client, token, b'plain text')[0] == 422
# Fresh cookie jars must still share the source-IP limit.
statuses = [upload(*session(), b'plain text')[0] for _ in range(17)]
assert statuses == [422]*16 + [429], statuses
with ThreadPoolExecutor(max_workers=12) as pool:
    readings = list(pool.map(read, range(120)))
counts = Counter(status for status, _ in readings)
assert counts == {200: 120}, counts
latencies = sorted(seconds for _, seconds in readings)
print(json.dumps({'requests': len(readings), 'concurrency': 12, 'statuses': dict(counts),
                  'p50_ms': round(latencies[59]*1000, 2), 'p95_ms': round(latencies[113]*1000, 2),
                  'max_ms': round(latencies[-1]*1000, 2)}, sort_keys=True))
print('PASS: TLS validation, Secure cookies, private paths, isolated image processing, invalid content, shared IP quota')
