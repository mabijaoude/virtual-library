import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    dataLayer: IArguments[];
    [key: `ga-disable-${string}`]: boolean | undefined;
    gtag?: typeof gtag;
  }
}

type Choice = "accepted" | "declined";
type State = { id: string; active: boolean; prompt: boolean };
const choiceKey = "virtual-library:analytics-choice";
const disabled: State = { id: "", active: false, prompt: false };
const denied = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };

export function gtag(...command: unknown[]): void;
export function gtag() {
  window.dataLayer.push(arguments);
}

export function measurementId(config: unknown) {
  const a = (config as { analytics?: Record<string, unknown> } | null)?.analytics;
  const policy = a?.regionPolicy as Record<string, unknown> | undefined;
  if (a?.enabled !== true || a.provider !== "ga4" || typeof a.measurementId !== "string" ||
      !/^G-[A-Z0-9]{6,20}$/.test(a.measurementId) || a.consentVersion !== 2 ||
      a.consentMode !== "regional-basic" || policy?.policyVersion !== 1 ||
      policy.endpoint !== "/privacy/region" || policy.unknownRegion !== "require-consent" ||
      policy.outsideProtectedRegions !== "auto-grant") return "";
  return a.measurementId;
}

export function generalRegion(result: unknown) {
  const r = result as Record<string, unknown> | null;
  return r?.region === "general" && r.policyVersion === 1 && r.consentMode === "regional-basic" &&
    r.analyticsDefault === "granted" && r.requiresConsent === false;
}

function savedChoice(): Choice | null {
  try {
    const saved = JSON.parse(localStorage.getItem(choiceKey) ?? "null");
    if ((saved?.version === 1 || saved?.version === 2) &&
        (saved.choice === "accepted" || saved.choice === "declined")) return saved.choice;
    return saved == null ? null : "declined";
  } catch {
    return "declined";
  }
}

async function localJson(path: string) {
  try {
    const response = await fetch(path, { cache: "no-store", redirect: "error", mode: "same-origin",
      referrerPolicy: "no-referrer", signal: AbortSignal.timeout(4000) });
    return response.ok ? await response.json() as unknown : null;
  } catch {
    return null;
  }
}

export function queuePageView(id: string) {
  // Set the global defaults before tag initialization. A per-event override
  // alone can leave the initial automatic page view with the full document URL.
  const page = { page_location: location.origin + "/", page_title: "Virtual Library", page_referrer: "",
    allow_google_signals: false, allow_ad_personalization_signals: false, allow_enhanced_conversions: false };
  gtag("set", page);
  gtag("js", new Date());
  gtag("config", id, { ...page, send_page_view: true });
}

function setTracking(id: string, allowed: boolean) {
  const key = `ga-disable-${id}` as const;
  window[key] = !allowed;
  if (!allowed) {
    if (window.gtag) gtag("consent", "update", { ...denied, analytics_storage: "denied" });
    return;
  }
  if (window.gtag) {
    gtag("consent", "update", { ...denied, analytics_storage: "granted" });
    return;
  }
  window.dataLayer ||= [];
  window.gtag = gtag;
  gtag("consent", "default", { ...denied, analytics_storage: "granted" });
  gtag("set", "url_passthrough", false);
  queuePageView(id);
  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
  document.head.append(script);
}

export function useAnalytics() {
  const [state, setState] = useState(disabled);
  const revision = useRef(0);
  useEffect(() => {
    let cancelled = false;
    let id = "";
    async function decide() {
      const request = ++revision.current;
      const saved = savedChoice();
      const allowed = saved ? saved === "accepted" : generalRegion(await localJson("/privacy/region"));
      if (cancelled || request !== revision.current) return;
      setTracking(id, allowed);
      setState({ id, active: allowed, prompt: !saved && !allowed });
    }
    const sync = (event: StorageEvent) => {
      if (id && (!event.key || event.key === choiceKey)) void decide();
    };
    window.addEventListener("storage", sync);
    void localJson("/runtime-config.json").then(config => {
      id = measurementId(config);
      if (id && !cancelled) void decide();
    });
    return () => {
      cancelled = true;
      window.removeEventListener("storage", sync);
    };
  }, []);
  const choose = (choice: Choice) => {
    if (!state.id) return;
    revision.current++;
    try {
      localStorage.setItem(choiceKey, JSON.stringify({ choice, version: 2 }));
    } catch { /* Keep the decision for this visit when storage is blocked. */ }
    const active = choice === "accepted";
    setTracking(state.id, active);
    setState({ ...state, active, prompt: false });
  };
  return { ...state, choose, dismiss: () => setState({ ...state, prompt: false }) };
}
