"""Play the standalone file from start to finish using DOM observations and physical key presses."""
import argparse
import json
from pathlib import Path
import subprocess
from time import monotonic
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".work" / "campaign"
PLAN = json.loads(subprocess.check_output(["node", "tests/paths.mjs"], cwd=ROOT))
KEY = "keycap-post/local-book-v1"


def run(browser, fast=False):
    context = browser.new_context(
        viewport={"width": 1366, "height": 768}, device_scale_factor=1,
        accept_downloads=True, offline=True, reduced_motion="reduce" if fast else "no-preference"
    )
    page = context.new_page()
    page.set_default_timeout(8000)
    errors, requests = [], []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("request", lambda req: requests.append(req.url[:180]) if req.url.startswith("http") else None)
    page.on("console", lambda msg: errors.append(msg.text) if msg.type in ("warning", "error") else None)
    began = monotonic()
    logs = []
    try:
        file = ROOT / "键盘上的小世界.html"
        page.goto(file.as_uri(),wait_until="networkidle")
        page.locator("#app.ready").wait_for()
        page.keyboard.press("Enter")
        for b in PLAN:
            page.wait_for_function("name=>document.querySelector('.location').textContent.includes(name)",arg=b["name"])
            page.locator("#hud").wait_for(state="visible")
            route_id=b["id"]
            if route_id % 3 == 0:
                if route_id==0 and not fast:
                    page.wait_for_timeout(1000)
                page.screenshot(path=OUT / f"island-{route_id//3+1}.jpg", quality=93)
            for n,step in enumerate(b["path"], start=1):
                if step["fly"]:
                    page.keyboard.press("Space")
                    page.wait_for_selector("[data-action=glide][aria-pressed=true]")
                k=step["k"]
                page.keyboard.press(("Digit" if k.isdigit() else "Key")+k)
                page.wait_for_function("i=>Number(document.querySelector('.steps b')?.textContent)===i", arg=n)
            page.wait_for_selector("dialog[open] .results")
            title = page.locator("#titleBar").inner_text()
            assert title == "完美投递", (title, b)
            records=page.evaluate("k=>JSON.parse(localStorage.getItem(k)).records", KEY)
            record=records[str(route_id)]
            expected="".join(("^" if step["fly"] else "")+step["k"] for step in b["path"])
            assert record["stamp"] == expected, (b,record)
            assert len(records) == route_id+1
            row = dict(id=route_id+1, name=b["name"], steps=len(b["path"]), mail=b["mail"], result=title,
                       elapsed=round(monotonic()-began,2))
            logs.append(row)
            print(json.dumps(row,ensure_ascii=False),flush=True)
            if route_id+1<len(PLAN):
                page.keyboard.press("Enter")
        page.reload(wait_until="networkidle")
        page.locator("#title [data-action=atlas]").click()
        page.wait_for_selector(".totals")
        totals=page.locator(".totals b").all_text_contents()
        assert len(totals)==3 and all("24 / 24" in v for v in totals), totals
        page.wait_for_timeout(350)
        page.screenshot(path=OUT / "full-book.jpg",quality=94)
        print("Reload",totals,flush=True)
        assert not errors and not requests, (errors, requests)
    except Exception:
        page.screenshot(path=OUT / "stop.png")
        print(page.locator("body").inner_text()[:1000],errors,requests,flush=True)
        raise
    finally:
        report={"version":browser.version,"fast":fast,"routes":logs,"errors":errors,"network":requests,
                "elapsed":round(monotonic()-began,3)}
        (OUT / ("reduced.json" if fast else "normal.json")).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
        context.close()


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--fast",action="store_true")
    parser.add_argument("--no-webgl",action="store_true")
    parser.add_argument("--channel",default="msedge")
    args=parser.parse_args()
    if args.no_webgl:OUT=OUT/'paper'
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,channel=args.channel,args=['--disable-webgl'] if args.no_webgl else [])
        try:
            run(browser,args.fast)
        finally:
            browser.close()
