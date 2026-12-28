"""Optional, local browser benchmark. See docs/performance.md for the protocol."""

from argparse import ArgumentParser
from pathlib import Path
from random import Random
from statistics import median
from urllib.parse import urlsplit
import json

from playwright.sync_api import sync_playwright

REVISIONS = Path(__file__).resolve().parents[1] / "src/worlds/assetRevisions.json"
ROOMS = sorted(json.loads(REVISIONS.read_text(encoding="utf8"))["assets"])
# Observe the same gate that releases navigation. An animation frame or a
# network-idle signal on its own can describe a partially assembled scene.
OBSERVE = """
(() => {
  localStorage.setItem("virtual-library:controls-guide-seen", "true");
  localStorage.setItem("virtual-library:quality", QUALITY);
  performance.setResourceTimingBufferSize(1000);
  const observer = new MutationObserver(() => {
    const main = document.querySelector("main[data-room-phase]");
    if (!main) return;
    if (main.dataset.roomPhase === "error") {
      window.arrivalError = true;
    } else if (main.dataset.roomPhase === "ready" && main.dataset.sceneInteractive === "true") {
      window.arrivalMs = Math.round(performance.now());
      observer.disconnect();
    }
  });
  observer.observe(document, {subtree: true, childList: true, attributes: true,
    attributeFilter: ["data-room-phase", "data-scene-interactive"]});
})();
"""
SAMPLE = """
() => {
  const canvas = document.querySelector("main canvas");
  const d = canvas.dataset;
  const gl = canvas.getContext("webgl2");
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const resources = performance.getEntriesByType("resource").filter(
    e => e.startTime < window.arrivalMs && new URL(e.name).origin === location.origin);
  return {
    room: d.sceneTheme, quality: d.quality, model: d.worldModelTier, hidden: document.hidden,
    renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unavailable",
    interactiveMs: window.arrivalMs, drawCalls: Number(d.drawCalls),
    triangles: Number(d.triangles), transferKiB: Math.round(
      resources.reduce((sum, e) => sum + e.transferSize, 0) / 1024)
  };
}
"""


def visit(browser, args, room):
    viewport = {"width": 390, "height": 844} if args.phone else {"width": 1440, "height": 810}
    with browser.new_context(viewport=viewport, device_scale_factor=3 if args.phone else 1,
                             is_mobile=args.phone, has_touch=args.phone) as context:
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script(OBSERVE.replace("QUALITY", json.dumps(args.quality)))
        if args.phone:
            client = context.new_cdp_session(page)
            client.send("Network.enable")
            client.send("Network.emulateNetworkConditions", dict(
                offline=False, latency=42, downloadThroughput=1_500_000, uploadThroughput=1_000_000))
        samples = []
        for cache in ("cold", "warm"):
            page.goto(args.url.rstrip("/") + "/?world=" + room, wait_until="commit")
            page.wait_for_function("window.arrivalMs || window.arrivalError", timeout=60000)
            if page.evaluate("Boolean(window.arrivalError)"):
                raise RuntimeError(f"{room} failed to open")
            if args.quality == "cinematic":
                page.wait_for_selector('canvas[data-world-model-tier="complete"]', timeout=60000)
            # Give the renderer a full telemetry window, outside the arrival timer.
            page.wait_for_timeout(1500)
            sample = page.evaluate(SAMPLE)
            if errors or sample["hidden"] or sample["room"] != room or not sample["drawCalls"]:
                raise RuntimeError(f"Invalid sample for {room} ({cache}) {errors}")
            samples.append(dict(cache=cache, **sample))
        return samples


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("url", help="Root URL of a running production build")
    parser.add_argument("--rooms", nargs="+", choices=ROOMS, default=ROOMS)
    parser.add_argument("--runs", type=int, default=3)
    parser.add_argument("--quality", choices=["auto", "lite", "balanced", "cinematic"], default="auto")
    parser.add_argument("--phone", action="store_true", help="Emulate touch, 390x844, DPR 3, 12 Mbps and 42 ms")
    args = parser.parse_args()
    url = urlsplit(args.url)
    if url.scheme not in ("http", "https") or not url.hostname or url.query or url.fragment:
        parser.error("Provide an HTTP(S) site URL without a query or fragment.")
    if args.runs < 1:
        parser.error("--runs must be positive")
    samples = []
    rng = Random(21)
    with sync_playwright() as playwright:
        for run in range(args.runs):
            with playwright.chromium.launch(channel="chromium", args=["--enable-gpu"]) as browser:
                version = browser.version
                for room in rng.sample(args.rooms, len(args.rooms)):
                    samples.extend(dict(run=run + 1, **s) for s in visit(browser, args, room))
    medians = []
    for room in args.rooms:
        for cache in ("cold", "warm"):
            group = [s for s in samples if s["room"] == room and s["cache"] == cache]
            fields = ("interactiveMs", "transferKiB", "drawCalls", "triangles")
            values = {k: median(s[k] for s in group) for k in fields}
            medians.append(dict(room=room, cache=cache, **values))
    print(json.dumps(dict(chromium=version, phone=args.phone, medians=medians, samples=samples), indent=2))


if __name__ == "__main__":
    main()
