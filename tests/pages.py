"""Exercise both games on a shared origin, and the gallery's return link.

Run npm run pages first. Use --live only after publication.
"""
import argparse
from contextlib import contextmanager
from hashlib import sha256
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / ".work" / "pages"
PATH = "/keycap-post/"
FILES = {PATH + route: SITE / route / "index.html" for route in ("", "original/", "album/")}
ORIGINAL = "keycap-post/local-book-v1"
OPTIMIZED = "keycap-post/preview-book-v1"


class Site(BaseHTTPRequestHandler):
    def do_GET(self):
        source = FILES.get(urlsplit(self.path).path)
        if source is None:
            self.send_error(404)
            return
        body = source.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


@contextmanager
def origin(live):
    if live:
        yield "https://zhangchuancheng.github.io"
        return
    with ThreadingHTTPServer(("127.0.0.1", 0), Site) as http:
        server = Thread(target=http.serve_forever, daemon=True)
        server.start()
        try:
            yield f"http://127.0.0.1:{http.server_port}"
        finally:
            http.shutdown()
            server.join()


def verify(browser, host, mobile, output):
    context = browser.new_context(
        viewport=dict(width=390, height=844) if mobile else dict(width=1366, height=768),
        has_touch=mobile, reduced_motion="reduce", service_workers="block"
    )
    page = context.new_page()
    page.set_default_timeout(15000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("request", lambda r: errors.append(r.url[:120]) if r.url.startswith("http")
            and r.url not in {host + path for path in FILES} else None)
    locate, key = page.locator, page.keyboard.press

    def open_page(route):
        path = PATH + route
        res = page.goto(host + path, wait_until="networkidle", timeout=60000)
        assert res.status == 200 and res.url == host + path, (res.status, res.url)
        assert res.headers["content-type"].startswith("text/html")
        body = res.body()
        assert body == FILES[path].read_bytes(), f"Published file differs at {path}"
        print(path, len(body), sha256(body).hexdigest(), flush=True)
        if route != "album/":
            locate("#app.ready #title:visible").wait_for()
            assert page.evaluate("typeof window.post === 'undefined'")

    def book(name):
        return page.evaluate("k => JSON.parse(localStorage.getItem(k))", name)

    def shot(name):
        page.screenshot(path=output / (name + ".jpg"), quality=87, animations="disabled")

    def act(selector):
        control = locate(selector)
        control.tap() if mobile else control.click()

    def steps(n):
        page.wait_for_function("n => +document.querySelector('.steps b').innerText === n", arg=n)

    try:
        open_page("original/")
        assert locate("[data-action=lanterns]").count() == 0 and book(OPTIMIZED) is None
        shot("original")
        key("Enter")
        for i, letter in enumerate("TY", 1):
            key("Key" + letter)
            steps(i)
        old = book(ORIGINAL)
        assert old["position"] == "TY"

        open_page("")
        assert book(ORIGINAL) == old and not book(OPTIMIZED)["position"]
        act("[data-action=lanterns]")
        assert locate("[data-action=lanterns]").get_attribute("aria-pressed") == "true"
        key("ArrowRight")
        assert book(OPTIMIZED)["options"]["scenery"] == 1
        shot("lights")
        key("ArrowLeft")
        act("[data-action=start]")
        locate("#hud:visible").wait_for()
        for text in ("引路", "停止"):
            act(".playTools .hint") if mobile else key("Slash")
            locate("#airmail svg:visible").wait_for()
            assert locate(".playTools .hint span").text_content() == text
        shot("guided")
        # Both Y → U → J and Y → H → J are shortest paths. Follow the plane
        # on touch, and use the alternate documented path with the keyboard.
        route = ""
        for i in range(1, 5):
            tip = locate("#notice kbd").inner_text()
            suggested = locate("#choices .suggested")
            assert suggested.get_attribute("data-action") == "hop-" + tip
            letter = tip if mobile else "TYHJ"[i - 1]
            route += letter
            act(".touchKey.suggested") if mobile else key("Key" + letter)
            steps(i)
        locate("dialog[open] .results").wait_for()
        assert locate("#titleBar").inner_text() == "完美投递"
        shot("delivered")
        new = book(OPTIMIZED)
        assert new["records"]["0"]["stamp"] == route and book(ORIGINAL) == old
        print("First route", route, flush=True)

        open_page("album/")
        assert locate("nav button").count() == 8
        for i in range(8):
            button = locate("nav button").nth(i)
            button.click()
            page.evaluate("Promise.all(Array.from(document.images, im => im.decode()))")
            assert button.get_attribute("aria-pressed") == "true"
            assert page.evaluate("Array.from(document.images).every(im => im.naturalWidth === 1440)")
        locate("#slider").press("End")
        assert locate("#slider").input_value() == "100"
        act('[data-cut="29"]')
        assert locate("#slider").input_value() == "29"
        locate("nav button").nth(1).click()
        page.evaluate("Promise.all(Array.from(document.images, im => im.decode()))")
        shot("album")
        act("header a")
        page.wait_for_url(host + PATH)
        locate("#app.ready #title:visible").wait_for()
        assert locate("[data-action=lanterns]").get_attribute("aria-pressed") == "true"
        assert book(OPTIMIZED)["records"] == new["records"] and book(ORIGINAL) == old
        page.goto(host + PATH + "original/", timeout=60000)
        locate("#app.ready").wait_for()
        key("Enter")
        steps(2)
        assert book(ORIGINAL)["position"] == "TY" and book(OPTIMIZED)["records"] == new["records"]
        assert not errors, errors
        print("Passed. Separate saves, perfect delivery, eight islands, album link and reload.", flush=True)
    except Exception:
        shot("failure")
        print("At", page.url, "errors", errors, page.locator("body").inner_text()[:350], flush=True)
        raise
    finally:
        context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--channel", default="msedge")
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--mobile", action="store_true", help="Test touch controls in portrait with WebGL off")
    args = parser.parse_args()
    output = ROOT / ".work" / "pages-check" / ("live" if args.live else "local") / args.channel
    output = output / ("mobile" if args.mobile else "desktop")
    output.mkdir(exist_ok=True, parents=True)
    with origin(args.live) as host, sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, channel=args.channel,
                                     args=["--disable-webgl"] if args.mobile else [])
        try:
            verify(browser, host, args.mobile, output)
        finally:
            browser.close()
