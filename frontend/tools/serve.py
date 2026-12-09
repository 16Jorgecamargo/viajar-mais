import functools
import http.server
import os
import sys


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        return


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
    root = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public")
    print(f"Viajar+ em http://127.0.0.1:{port}")
    Server(("127.0.0.1", port), functools.partial(Handler, directory=root)).serve_forever()
