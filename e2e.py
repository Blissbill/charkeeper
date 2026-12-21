"""Exercise the built site under the GitHub Pages prefix, including offline reload."""
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


class Pages(SimpleHTTPRequestHandler):
    offline = False

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if Pages.offline:
            return self.send_error(503)
        if not self.path.startswith("/charkeeper/"):
            return self.send_error(404)
        self.path = self.path[len("/charkeeper"):]
        super().do_GET()

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory="dist", **kwargs)


def check(browser, url):
    context = browser.new_context(viewport={"width": 1024, "height": 768}, has_touch=True)
    page = context.new_page()
    page.set_default_timeout(12000)
    print(browser.browser_type.name, "start", flush=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(url)
    page.get_by_text("Открыть пример").tap()
    page.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.ready.then(r => !!r.active)", timeout=60000)
    assert page.evaluate("navigator.serviceWorker.ready.then(r=>r.scope)") == url
    page.locator("nav").get_by_text("Вещи").wait_for()
    page.wait_for_function("""async () => {
        const db = await new Promise(resolve => {
            const req = indexedDB.open('tablet-sheets');
            req.onsuccess = () => resolve(req.result);
        });
        const read = db.transaction('settings').objectStore('settings').get('last');
        db.close();
        return new Promise(resolve => {read.onsuccess = () => resolve(!!read.result?.value)});
    }""")
    page.goto(url)
    page.locator("nav").get_by_text("Вещи").wait_for()
    assert page.evaluate("!!navigator.serviceWorker.controller")
    print(browser.browser_type.name, "worker active", flush=True)
    # WebKit blocks reloads before reaching the service worker with set_offline.
    if browser.browser_type.name == "chromium":
        context.set_offline(True)
    elif not os.getenv("SITE_URL"):
        Pages.offline = True
    else:
        context.route("**/*", lambda route: route.abort())
    page.goto(url)
    page.locator("nav").get_by_text("Вещи").tap()
    page.get_by_text("Каталог предметов").tap()
    page.get_by_label("Поиск предметов").fill("bag of holding")
    page.locator(".catalog-result").first.tap()
    assert "500" in page.locator(".catalog-summary").inner_text()
    page.get_by_text("Добавить в вещи", exact=True).tap()
    page.locator(".inventory-name").filter(has_text="Сумка хранения").wait_for()
    page.wait_for_function("""async () => {
        const db = await new Promise(resolve => {
            const req = indexedDB.open('tablet-sheets');
            req.onsuccess = () => resolve(req.result);
        });
        const read = db.transaction('sheets').objectStore('sheets').getAll();
        db.close();
        return new Promise(resolve => {read.onsuccess = () =>
            resolve(read.result.some(s => s.items.some(x => x.catalogId === 'bag-of-holding')))});
    }""")
    page.goto(url)
    page.locator("nav").get_by_text("Вещи").tap()
    page.locator(".inventory-name").filter(has_text="Сумка хранения").wait_for()
    assert not errors, errors
    print(browser.browser_type.name, urlsplit(url).path, "offline sheet, catalog and persistence OK", flush=True)
    Pages.offline = False
    context.close()
    browser.close()


with ThreadingHTTPServer(("127.0.0.1", 0), Pages) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = os.getenv("SITE_URL", f"http://127.0.0.1:{server.server_port}/charkeeper/")
    check(pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL"), args=["--no-proxy-server"]), url)
    check(pw.webkit.launch(), url)
    server.shutdown()
