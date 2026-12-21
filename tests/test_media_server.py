import io
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
from wsgiref.util import FileWrapper

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT / 'services'), str(ROOT / 'dist')]
import media_server as server
import uvd_source


class TestWebMedia(unittest.TestCase):
    def test_links(self):
        self.assertEqual(server.public_link("https://youtu.be/abcdefghijk?si=abcd"),
                         "https://www.youtube.com/watch?v=abcdefghijk")
        self.assertEqual(server.public_link("https://www.instagram.com/reel/abc/?igsh=private"),
                         "https://www.instagram.com/reel/abc/")
        self.assertEqual(server.public_link("https://www.instagram.com/myname/reels/abc/"),
                         "https://www.instagram.com/reel/abc/")
        for link in ["https://facebook.com/redirect?u=x", "file:///etc", "https://localhost/private",
                     "https://youtube.com/watch?v=not-valid", "https://instagram.com/user"]:
            with self.assertRaises(ValueError):
                server.public_link(link)

    def test_selection_and_download(self):
        raw = (ROOT / 'dist/samples/demo.webm').read_bytes()
        def fake(body, folder, budget, logger):
            self.assertEqual(body['format'], '1')
            (folder / 'clip.webm').write_bytes(raw)
            return {'saved': True}

        def inspect(ydl, url, budget):
            self.assertEqual(budget, server.MAX_BYTES)
            return ({'title': 'Test', 'formats': [{'format_id':'1', 'height':144, 'ext':'webm'}]},
                    [{'id':'1'}])

        def send(body, origin=server.SITE):
            payload = json.dumps(body).encode()
            env = {'PATH_INFO': '/video', 'HTTP_ORIGIN': origin, 'REQUEST_METHOD': 'POST',
                   'CONTENT_TYPE': 'text/plain;charset=UTF-8', 'CONTENT_LENGTH': str(len(payload)),
                   'wsgi.input': io.BytesIO(payload), 'wsgi.file_wrapper': FileWrapper}
            status = []
            output = server.app(env, lambda code, headers: status.append(code))
            try:
                return status[0], b''.join(output)
            finally:
                if hasattr(output, 'close'):
                    output.close()
        data = {'url': 'https://youtu.be/abcdefghijk'}
        with patch.object(uvd_source, 'process', fake), patch.object(uvd_source, 'inspect_video', inspect):
            self.assertEqual(send(data, 'https://example.org')[0], '403 Forbidden')
            self.assertEqual(json.loads(send(data)[1])['formats'][0]['id'], '1')
            self.assertEqual(send(dict(data, format='1')), ('200 OK', raw))

        for cause, expected, text in [('http error 403', '422', 'declined access'),
                                      ('http error 429', '503', 'limiting online requests'),
                                      ('timed out', '504', 'did not respond')]:
            async def rejected(source, url):
                source.logger.seen.add(cause)
                raise ValueError('sensitive details')
            with patch.object(server.YtDlpSource, 'qualities', rejected):
                status, reply = send(data)
                self.assertTrue(status.startswith(expected))
                self.assertIn(text, json.loads(reply)['error'])
                self.assertNotIn(b'sensitive', reply)


if __name__ == '__main__':
    unittest.main()
