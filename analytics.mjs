// Cookieless visit analytics. Events carry fixed names only, never link addresses or typed text.
const TOKEN = "phc_sgPstsSbvVycgaXvKAHxEMkm6hwBHmvP6Y4QZME3TBt3"; // Public by design.
const IDLE = 60000;
const beacon = { transport: "sendBeacon", send_instantly: true };
const labels = {
  "github.com": "github",
  "www.linkedin.com": "linkedin",
  "www.codechef.com": "codechef",
  "vaani-tutor.vercel.app": "live_app",
  "komute.org": "live_app",
};

function sectionOf(element) {
  const section = element?.closest("article[id], section, footer");
  return section ? section.id || "hero" : null;
}

function linkLabel(link) {
  if (link.getAttribute("href").startsWith("#")) return null;
  if (link.id === "draft") return "email_draft";
  if (link.protocol === "mailto:") return "email";
  if (link.host === location.host) {
    if (link.pathname.endsWith("/resume.pdf")) return "resume";
    if (link.pathname.startsWith("/evidence/")) return "evidence";
  }
  return labels[link.hostname] ?? "other";
}

async function locate() {
  try {
    const response = await fetch("/api/geo", { signal: AbortSignal.timeout(1500) });
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
}

function trackLinks(posthog) {
  const onClick = (event) => {
    const link = event.target.closest("a[href]");
    const label = link && linkLabel(link);
    if (label) posthog.capture("link_clicked", { label, section: sectionOf(link) }, beacon);
  };
  document.addEventListener("click", onClick);
  document.addEventListener("auxclick", (event) => {
    if (event.button === 1) onClick(event);
  });
}

function trackDemos(posthog) {
  for (const [demo, selector, type] of [
    ["komute", "#scenario", "change"],
    ["mask", "#agent .privacy", "input"],
    ["ocr", ".snapshot", "change"],
    ["face", "#run-face", "click"],
  ])
    document
      .querySelector(selector)
      .addEventListener(type, () => posthog.capture("demo_used", { demo }), { once: true });
}

function trackTime(posthog) {
  const totals = new Map();
  let lastInput = Date.now();
  const active = () => (lastInput = Date.now());
  for (const type of ["pointerdown", "pointermove", "keydown", "wheel", "scroll", "touchstart"])
    addEventListener(type, active, { passive: true });
  setInterval(() => {
    if (document.visibilityState !== "visible" || Date.now() - lastInput > IDLE) return;
    const section = sectionOf(document.elementFromPoint(innerWidth / 2, innerHeight / 2));
    if (section) totals.set(section, (totals.get(section) ?? 0) + 1);
  }, 1000);
  const send = () => {
    for (const [section, seconds] of totals)
      posthog.capture("section_time", { section, seconds }, beacon);
    totals.clear();
  };
  addEventListener("pagehide", send);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") send();
    else active();
  });
}

export async function start() {
  const [{ default: posthog }, place] = await Promise.all([
    import("./assets/analytics/posthog.mjs"),
    locate(),
  ]);
  posthog.init(TOKEN, {
    api_host: "https://eu.i.posthog.com",
    defaults: "2026-08-30",
    cookieless_mode: "always",
    person_profiles: "never",
    autocapture: false, // Link addresses and demo text can contain what a visitor typed.
    rageclick: false,
    capture_heatmaps: true,
    capture_pageview: true,
    capture_pageleave: true,
    capture_dead_clicks: false,
    capture_performance: false,
    capture_exceptions: false,
    disable_session_recording: true,
    disable_surveys: true,
    advanced_disable_flags: true,
    disable_compression: true, // Keeps payloads readable in the network tab and tests.
    before_send: (event) => {
      if (event) Object.assign(event.properties, place);
      return event;
    },
  });
  trackLinks(posthog);
  trackDemos(posthog);
  trackTime(posthog);
}
