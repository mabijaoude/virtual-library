import { afterEach, describe, expect, it, vi } from "vitest";
import { generalRegion, gtag, measurementId, queuePageView } from "./analytics";
import defaults from "../public/runtime-config.json";

afterEach(() => vi.unstubAllGlobals());

describe("Optional host analytics", () => {
  it("queues Arguments objects for gtag-js-arguments-v1", () => {
    const dataLayer: IArguments[] = [];
    vi.stubGlobal("window", { dataLayer });
    gtag("event", "page_view");
    expect(Object.prototype.toString.call(dataLayer[0])).toBe("[object Arguments]");
    expect(Array.isArray(dataLayer[0])).toBe(false);
    expect(Array.from(dataLayer[0])).toEqual(["event", "page_view"]);
  });

  it("sets the clean page before initialization and queues just one automatic view", () => {
    const dataLayer: IArguments[] = [];
    vi.stubGlobal("window", { dataLayer });
    vi.stubGlobal("location", new URL("https://example.org/?world=heritage&search=private#chapter"));
    queuePageView("G-EXAMPLE123");
    expect(dataLayer.map(row => row[0])).toEqual(["set", "js", "config"]);
    const page = { page_location: "https://example.org/", page_title: "Virtual Library", page_referrer: "" };
    expect(dataLayer[0][1]).toMatchObject(page);
    expect(dataLayer[2][2]).toMatchObject({ ...page, send_page_view: true });
    expect(JSON.stringify(dataLayer)).not.toContain("private");
  });

  it("leaves tracking disabled in the static release and rejects invalid policy settings", () => {
    const analytics = { ...defaults.analytics, enabled: true, provider: "ga4", measurementId: "G-EXAMPLE123" };
    expect(measurementId(defaults)).toBe("");
    expect(measurementId({ analytics })).toBe(analytics.measurementId);
    for (const change of [{ enabled: false }, { measurementId: "invalid" }, { consentVersion: 1 },
      { regionPolicy: { ...analytics.regionPolicy, endpoint: "//other.example" } }]) {
      expect(measurementId({ analytics: { ...analytics, ...change } })).toBe("");
    }
  });

  it("only permits automatic activation after an explicit, consistent general decision", () => {
    const result = { region: "general", consentMode: "regional-basic", policyVersion: 1,
      analyticsDefault: "granted", requiresConsent: false };
    expect(generalRegion(result)).toBe(true);
    for (const change of [{ region: "unknown" }, { region: "protected" }, { policyVersion: 0 },
      { analyticsDefault: "denied" }, { requiresConsent: true }, { consentMode: undefined }]) {
      expect(generalRegion({ ...result, ...change })).toBe(false);
    }
    expect(generalRegion(null)).toBe(false);
    expect(generalRegion({ region: "general" })).toBe(false);
  });
});
