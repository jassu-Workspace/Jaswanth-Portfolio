// Private results page. The password and the PostHog key stay on the server.
import { createHash, timingSafeEqual } from "node:crypto";

const names = {
  hero: "Cover",
  experience: "Experience",
  work: "Other projects",
  komute: "Komute",
  vaani: "Vaani Tutor",
  agent: "Project 171",
  ocr: "Lightning OCR",
  vision: "AuthentiTrace Vision",
  skills: "Skills",
  opensource: "Open source",
  reading: "Reading",
  about: "About",
  credentials: "Credentials",
  contact: "Contact",
  resume: "Résumé",
  email: "Email",
  email_draft: "Email draft",
  github: "GitHub",
  linkedin: "LinkedIn",
  codechef: "CodeChef",
  live_app: "Live apps",
  evidence: "Evidence files",
  other: "Other links",
  mask: "Text masking",
  face: "Face masking",
};
const LAUNCH = 1798046100; // 23 Dec 2026, 17:15 UTC. Earlier events are test visits.
const label = (name) => (Object.hasOwn(names, name) ? names[name] : String(name));
// Anyone can send events with the public token, so treat every value as hostile.
const safe = (text) =>
  String(text).replace(/[&<>"']/g, (character) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[character];
  });
const regions = new Intl.DisplayNames(["en"], { type: "region" });
const place = (city, country) =>
  [city, /^[A-Z]{2}$/.test(country) ? regions.of(country) : country].filter(Boolean).join(", ");
const duration = (seconds) => {
  const total = Math.round(seconds);
  return total < 60 ? total + "s" : Math.floor(total / 60) + "m " + (total % 60) + "s";
};
const when = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function reply(status, body, headers) {
  return new Response(
    `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Portfolio visits</title>
<link rel="icon" href="/assets/jd.svg">
<link rel="stylesheet" href="/admin.css">
${body}
</html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow",
        ...headers,
      },
    },
  );
}

function allowed(request, password) {
  const [scheme, encoded = ""] = (request.headers.get("authorization") ?? "").split(" ");
  if (scheme !== "Basic") return false;
  const login = Buffer.from(encoded, "base64").toString("utf8");
  const hash = (text) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(login.slice(login.indexOf(":") + 1)), hash(password));
}

async function query(name, sql) {
  const response = await fetch(
    `https://eu.posthog.com/api/projects/${process.env.POSTHOG_PROJECT_ID}/query/`,
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.POSTHOG_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, query: { kind: "HogQLQuery", query: sql } }),
      signal: AbortSignal.timeout(20000),
    },
  );
  if (!response.ok) throw new Error("PostHog returned " + response.status);
  const { results } = await response.json();
  if (!Array.isArray(results)) throw new Error("PostHog returned no results");
  return results;
}

function load(days) {
  const period = `properties.$host = 'jaswanth.dpdns.org' and toUnixTimestamp(timestamp) >= ${LAUNCH} and timestamp >= now() - interval ${days} day`;
  const source =
    "coalesce(nullIf(toString(properties.utm_source), ''), nullIf(toString(properties.$referring_domain), '$direct'), 'Direct')";
  const visitors = "toFloat(uniq(distinct_id))";
  const row = (kind, name, value, event) =>
    `select '${kind}' as kind, ${name} as name, ${value} as value from events where ${period} and event = '${event}' group by name`;
  const totals = [
    row("total", "'visitors'", visitors, "$pageview"),
    row("total", "'seconds'", "sum(toFloat(properties.seconds))", "section_time"),
    row(
      "total",
      "'scroll'",
      "avg(toFloat(properties.$prev_pageview_max_scroll_percentage))",
      "$pageleave",
    ),
    row("source", source, visitors, "$pageview"),
    row("company", "toString(properties.utm_campaign)", visitors, "$pageview"),
    row(
      "place",
      "concat(coalesce(toString(properties.city), ''), '|', coalesce(toString(properties.country), ''))",
      visitors,
      "$pageview",
    ),
    row("device", "toString(properties.$device_type)", visitors, "$pageview"),
    row(
      "section",
      "toString(properties.section)",
      "sum(toFloat(properties.seconds)) / uniq(distinct_id)",
      "section_time",
    ),
    row("link", "toString(properties.label)", "toFloat(count())", "link_clicked"),
    row("demo", "toString(properties.demo)", "toFloat(count())", "demo_used"),
  ].join(" union all ");
  return Promise.all([
    query(
      "admin totals",
      `select kind, name, value from (${totals}) order by kind = 'total' desc, value desc limit 1000`,
    ),
    query(
      "admin visits",
      `select toUnixTimestamp(min(timestamp)) as started, any(toString(properties.country)), any(toString(properties.city)), any(${source}), any(toString(properties.utm_campaign)), sumIf(toFloat(properties.seconds), event = 'section_time'), countIf(event = 'link_clicked' and properties.label = 'resume'), groupUniqArrayIf(toString(properties.section), event = 'section_time') from events where ${period} group by distinct_id order by started desc limit 20`,
    ),
  ]);
}

function page(days, rows, visits) {
  const pick = (kind) => rows.filter((row) => row[0] === kind && row[1] && row[1] !== "|");
  const value = (kind, name) =>
    Number(rows.find((row) => row[0] === kind && row[1] === name)?.[2] ?? 0);
  const visitors = value("total", "visitors");
  const tiles = [
    ["Visitors", visitors],
    ["Résumé opens", value("link", "resume")],
    ["Contact clicks", value("link", "email") + value("link", "email_draft")],
    ["Average active time", duration(visitors ? value("total", "seconds") / visitors : 0)],
    ["Average scroll", Math.round(value("total", "scroll") * 100) + "%"],
  ];
  const table = (title, kind, unit, name = label, show = String) => {
    const top = pick(kind)
      .sort((a, b) => b[2] - a[2])
      .slice(0, 10);
    const lines = top.map(
      ([, key, amount]) =>
        `<tr><th scope="row">${safe(name(key))}<progress aria-hidden="true" max="${Number(top[0][2])}" value="${Number(amount)}"></progress></th><td>${safe(show(amount))}</td></tr>`,
    );
    return `<table><caption>${title} (${unit})</caption>${lines.join("") || "<tr><td>None yet</td></tr>"}</table>`;
  };
  const visit = ([started, country, city, source, company, seconds, resumes, sections]) => {
    const facts = [
      place(city, country) || "Unknown place",
      label(source),
      company && company + " link",
      duration(Number(seconds)) + " active",
      sections.length && "read " + sections.map(label).join(", "),
      resumes && "opened résumé",
    ];
    return `<li><time>${when.format(Number(started) * 1000)}</time> ${safe(facts.filter(Boolean).join(" · "))}</li>`;
  };
  const range = (n) =>
    `<a href="/admin?days=${n}"${n === days ? ' aria-current="page"' : ""}>Last ${n} days</a>`;
  return `<header><h1>Portfolio visits</h1><nav aria-label="Period">${range(7)}${range(30)}<a href="https://eu.posthog.com/project/${process.env.POSTHOG_PROJECT_ID}">Heatmap in PostHog ↗</a></nav></header>
<main>
<dl>${tiles.map(([name, amount]) => `<div><dt>${name}</dt><dd>${amount}</dd></div>`).join("")}</dl>
<div>
${table("Where from", "source", "visitors")}
${table("Company links", "company", "visitors", String)}
${table("Places", "place", "visitors", (key) => {
  const [city, country] = String(key).split("|");
  return place(city, country);
})}
${table("Active time by section", "section", "per visitor", label, duration)}
${table("Links opened", "link", "clicks")}
${table("Demos used", "demo", "uses")}
${table("Devices", "device", "visitors", String)}
</div>
<h2>Latest visits (India time)</h2>
${visits.length ? `<ol>${visits.map(visit).join("")}</ol>` : "<p>No visits in this period.</p>"}
</main>`;
}

export async function GET(request) {
  const { ADMIN_PASSWORD = "", POSTHOG_KEY, POSTHOG_PROJECT_ID = "" } = process.env;
  if (!/^\d{6,12}$/.test(ADMIN_PASSWORD) || !POSTHOG_KEY || !/^\d+$/.test(POSTHOG_PROJECT_ID))
    return reply(503, "<main><h1>Not set up</h1><p>Check the settings in Vercel.</p></main>");
  if (!allowed(request, ADMIN_PASSWORD))
    return reply(401, "<main><h1>Password needed</h1></main>", {
      "WWW-Authenticate": 'Basic realm="Portfolio visits", charset="UTF-8"',
    });
  const days = new URL(request.url).searchParams.get("days") === "30" ? 30 : 7;
  try {
    return reply(200, page(days, ...(await load(days))));
  } catch (error) {
    console.error("Admin page:", error.message);
    return reply(
      502,
      "<main><h1>No answer from PostHog</h1><p>Wait a minute, then reload. The Vercel logs show the reason.</p></main>",
    );
  }
}
