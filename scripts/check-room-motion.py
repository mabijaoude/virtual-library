"""Check individual room animations in a running build. See docs/scene-development.md."""

from argparse import ArgumentParser
from pathlib import Path
import json
import re

from playwright.sync_api import sync_playwright

ROOMS = sorted(json.loads((Path(__file__).resolve().parents[1] /
                           "src/worlds/assetRevisions.json").read_text(encoding="utf8"))["assets"])

# A lit hearth still changes pixels if the flames freeze but the embers move.
# Watch each program separately, after Fiber has bound its actual uniforms.
OBSERVE = r"""
(() => {
  localStorage.setItem("virtual-library:controls-guide-seen", "true");
  localStorage.setItem("virtual-library:quality", QUALITY);
  const gl = WebGL2RenderingContext.prototype;
  const locate = gl.getUniformLocation, send = gl.uniform1f;
  const samples = new WeakMap();
  window.clocks = [];
  gl.getUniformLocation = function(program, name) {
    const at = locate.apply(this, arguments);
    if (at && /^(time|seconds|clock|drift|roomTime|gardenTime|flightTime|roll)$/.test(name)) {
      const source = this.getAttachedShaders(program).map(s => this.getShaderSource(s)).join("\n");
      const type = source.match(/#define SHADER_TYPE (\w+)/)?.[1];
      // Dust intentionally holds still on Lite.
      if (QUALITY === "lite" && type === "PointsMaterial" && name === "seconds") return at;
      const sample = {type, name, changes: 0, value: null};
      samples.set(at, sample);
      clocks.push(sample);
    }
    return at;
  };
  gl.uniform1f = function(location, value) {
    const sample = samples.get(location);
    if (sample && sample.value !== value) {
      sample.changes++;
      sample.value = value;
    }
    return send.apply(this, arguments);
  };
})();
"""


def toggle(page, label):
    page.locator(".controls-button").click()
    if not page.locator("#scene-quality").is_visible():
        page.locator("summary").filter(has_text="Brightness").click()
    page.get_by_role("button", name=label + " room motion", exact=True).click()
    page.keyboard.press("Escape")
    page.wait_for_selector("#display-settings", state="hidden")
    page.wait_for_timeout(350)


def check(page, url, room, quality):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(OBSERVE.replace("QUALITY", json.dumps(quality)))
    page.goto(url.rstrip("/") + "/?world=" + room, wait_until="commit")
    detail = '[data-world-model-tier="complete"]' if quality == "cinematic" else ""
    page.wait_for_selector('main[data-scene-interactive="true"] canvas' + detail, timeout=60000)
    page.wait_for_timeout(550)
    page.locator(".controls-button").click()
    page.get_by_role("button", name=re.compile("^Go to the ")).click()
    page.wait_for_timeout(400)
    arrival = page.evaluate("clocks.map(s => s.changes)")
    page.wait_for_timeout(500)
    drawn = page.evaluate("clocks.filter(s => s.changes)")
    frozen = [s for s in drawn if s["changes"] < 2]
    if not drawn or frozen:
        raise RuntimeError(f"{room} {quality} missing or frozen clocks: {frozen}")
    visible = page.evaluate("clocks.map(s => s.changes)")
    moving = [i for i, count in enumerate(visible) if i < len(arrival) and count > arrival[i]]
    toggle(page, "Pause")
    held = page.evaluate("clocks.map(s => s.changes)")
    page.wait_for_timeout(500)
    if held != page.evaluate("clocks.map(s => s.changes)"):
        raise RuntimeError(f"{room} {quality} kept moving during pause")
    toggle(page, "Resume")
    page.wait_for_timeout(500)
    resumed = page.evaluate("clocks.map(s => s.changes)")
    # Check each clock visible from the stop. Entrance-only effects may be culled.
    stuck = [i for i in moving if resumed[i] == held[i]]
    if not moving or stuck or errors:
        raise RuntimeError(f"{room} {quality} failed to resume: {stuck} {errors}")
    print(room, quality, len(drawn), "animated programs, pause and resume OK", flush=True)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("url", help="Root URL of a running build")
    parser.add_argument("--rooms", nargs="+", choices=ROOMS, default=ROOMS)
    tiers = ["lite", "balanced", "cinematic"]
    parser.add_argument("--quality", nargs="+", choices=tiers, default=tiers)
    args = parser.parse_args()
    with sync_playwright() as pw, pw.chromium.launch(channel="chromium", args=["--enable-gpu"]) as browser:
        for quality in args.quality:
            for room in args.rooms:
                with browser.new_page(reduced_motion="no-preference") as page:
                    check(page, args.url, room, quality)
