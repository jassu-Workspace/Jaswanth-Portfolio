# Portfolio analytics

Status: approved by Jaswanth on 2026-12-23, with approximate location and per-company links added.
Plan: [2026-12-23-analytics.md](../plans/2026-12-23-analytics.md). Items marked "call" were shown to him as defaults.

## Intent

Jaswanth wants to know how visitors use the portfolio: where they come from, which projects hold attention, and what leads to a résumé open or contact click. He wants to use this during job applications.

He chose cookieless tracking with no consent banner. He gave up session replay and reliable returning-visitor counts for it. He also wants approximate location and no visible tracker. The footer line stays, because visitors must be able to find out.

**Goals:** traffic by application channel and company link, country and city, active time per section and project, scroll depth, heatmap, and résumé, contact, link and demo actions.

**Non-goals:** session replay, precise location, fingerprinting, identifying individual recruiters, bypassing ad blockers.

**Failure, even if it works:** typed text leaves the browser, the page gets slower to read, or a banner appears.

## Approaches

| Approach | Gain | Cost |
|---|---|---|
| **A. PostHog library served from our own domain (call)** | Heatmap and scroll data. No third-party scripts. | About 128 KB gzipped. We update it by hand. |
| B. PostHog's hosted snippet | Updates itself. | The site must trust scripts from PostHog's domains. Its inline snippet also breaks our security policy. |
| C. Our own calls to PostHog's API | Tiny. | No ready-made heatmap. We must reproduce the library's cookieless protocol. |

A keeps `script-src` unchanged and still delivers the heatmap. The page already loads its face model with the same on-demand import.

## What gets recorded

| Event | When | Data sent |
|---|---|---|
| Page view and leave | Built in | Page URL with UTM tags, referrer, device, browser, scroll depth |
| Heatmap | Built in | Pointer and click coordinates |
| Location | Added to every event | Country code and city name |
| `section_time` | Page is hidden or left | Section name, active seconds since the last send |
| `link_clicked` | Link click | Fixed label and section name |
| `demo_used` | First use of each demo per page load | Demo name: `komute`, `mask`, `ocr` or `face` |

Link labels: `resume`, `email`, `email_draft`, `github`, `linkedin`, `codechef`, `live_app`, `evidence`, `other`. The section name shows which project a GitHub link belongs to.

**Active time.** Once a second, find the innermost section or project at the middle of the screen. Add one second to it if the tab is visible and the visitor gave input in the last 60 seconds (call). Only one section counts at a time. The existing observer covers only the four main projects, so it stays as it is.

**Location.** A Vercel function at `/api/geo` reads the country and city that Vercel derives from the request. It returns only those two values. Our code never reads, stores or forwards the IP address. If the lookup fails or takes over 1.5 seconds, events go out without location.

**Sending.** Use `sendBeacon` for `section_time` and link clicks. The résumé opens in the same tab, so a normal request could be lost.

## Privacy rules

1. **Automatic click capture stays off.** It would leak typed text in two places:
   - The contact form puts the visitor's name, email and message inside the `#draft` link address.
   - The masking demo copies typed text into `.raw` and `.mask` as ordinary page text.
2. Custom events never send a link address, element text or field value. They send only the fixed names above.
3. Set `cookieless_mode: "always"` and `person_profiles: "never"`.
4. Turn off replay, surveys, feature flags, dead clicks, web vitals and exception capture.
5. The footer says: "Visit analytics by PostHog, including approximate location. No cookies, and nothing you type is recorded."

Without automatic capture, PostHog's per-element clickmap is unavailable. The coordinate heatmap still shows where people click.

## When it runs

- Only on `jaswanth.dpdns.org`. Local files, localhost, tests and Vercel previews send nothing.
- After the page finishes loading. A failed or blocked load changes nothing for the visitor.
- Not in Jaswanth's own browsers. Opening `/?notrack` once per browser stores an opt-out flag. PostHog cannot filter his visits for us, because this mode removes the IP address.

## Files

| File | Change |
|---|---|
| `analytics.mjs` | New. PostHog setup, section timer and event labels. |
| `assets/analytics/posthog.mjs`, `posthog-license.txt` | New. Pinned `posthog-js` 1.467.9 `module.no-external.js` and its licence. |
| `api/geo.mjs` | New. The location function. |
| `app.js` | Host and opt-out check, then the import. |
| `index.html` | Footer line. |
| `vercel.json`, `server.mjs` | Add `connect-src 'self' https://eu.i.posthog.com` to the security policy. |
| `server.mjs` | Add the new files to its public file list. |
| `docs/resume.html`, `assets/resume.pdf` | Tag the portfolio link with `utm_source=resume`. Visible text and the current two-page length stay the same. |
| `tests/` | The checks below. |

`script-src` and `frame-ancestors` do not change. View the heatmap with PostHog's screenshot option, not its iframe option.

This uses PostHog's EU region (call). The US region needs a different `connect-src` host.

## Checks

- The security policy is identical in `vercel.json` and `server.mjs`.
- No PostHog request from another host, or with the opt-out flag set.
- Type marker text into the demo and contact form, then click the copied text and the draft link. The marker never appears in any request. The test reads uncompressed payloads and first confirms that expected events arrived, so it cannot pass on an empty capture.
- `/api/geo` returns only country and city, is never cached, and handles missing or badly encoded values.
- Events still arrive when the location lookup fails.
- Active time stops when the tab is hidden and after 60 idle seconds. Hiding the tab twice does not count time twice.
- A résumé click still sends its event when the page navigates away.
- With PostHog blocked, the page works and shows no error.
- No cookies or PostHog storage appear, and no security policy violations.
- Existing tests pass.
- After deployment, one real visit appears in PostHog.

## Jaswanth's setup

1. Create a free PostHog project in the **EU** region.
2. In Settings > Project > Web analytics, turn on **Enable cookieless tracking**. PostHog discards every event without it.
3. Send the public project token. It is safe to publish. Never send a personal API key.
4. After deployment, open `/?notrack` once in each of your browsers.
5. Choose the home page for heatmaps. The free plan allows three pages.

Links to share:

```text
https://jaswanth.dpdns.org/?utm_source=linkedin
https://jaswanth.dpdns.org/?utm_source=github
https://jaswanth.dpdns.org/?utm_source=job_application&utm_campaign=acme
```

Replace `acme` with the company name for each application. A forwarded link still carries that name, so it does not prove who opened it.

The private `/admin` page below shows the results.

## Private admin page

Added on 2026-12-23. Jaswanth chose a private `/admin` page over embedding PostHog's dashboard, whose links are public on the free plan, and over a bookmark.

- `/admin` maps to `api/admin.mjs`. The browser asks for a password. The function checks it, queries PostHog and returns finished HTML with no scripts.
- It covers 7 or 30 days: visitors, résumé opens, contact clicks, average active time, scroll depth, sources, company links, places, time per section, links, demos, devices and the 20 latest visits.
- Settings live only in Vercel: `ADMIN_PASSWORD` (6 to 12 digits, Jaswanth's choice), `POSTHOG_KEY` (Query Read permission only) and `POSTHOG_PROJECT_ID`. The page stays closed if one is missing or invalid.
- The PostHog key never reaches the browser. Error pages do not show PostHog's response.
- Anyone can send events with the public token, so every value is escaped before display.
- Responses are never cached or indexed. No public page links to `/admin`.
- The function cannot limit login attempts, because functions share no memory. A Vercel Firewall rule must limit `/admin` and `/api/admin` to 20 requests per 10 minutes for each IP address.
- The heatmap stays in PostHog.

## Limits

- Visitor IDs reset daily. Someone who returns tomorrow counts as a new visitor, so weekly and monthly totals run high.
- People on the same network with the same browser can count as one visitor.
- City is a guess from the network address. VPNs, offices and mobile networks can show the wrong one.
- PostHog's server-side bot filtering does not run. Its library still drops browsers that identify as bots.
- Ad blockers hide some visitors.
- Opening the résumé PDF directly is not recorded.
- An email click shows intent. It does not prove that an email was sent.

## Left to the builder

Function bodies and test layout. A scratch trial on 2026-12-23 confirmed that version 1.467.9 sends page views and heatmap data with feature flags off, contacts only `eu.i.posthog.com`, and stores nothing in the browser.

## Sources

- [Cookieless tracking](https://posthog.com/tutorials/cookieless-tracking)
- [Data collection by mode](https://posthog.com/docs/privacy/data-collection)
- [Heatmaps and free plan limit](https://posthog.com/docs/toolbar/heatmaps)
- [Vercel location headers](https://vercel.com/docs/headers/request-headers)
- [Self-contained library builds](https://posthog.com/docs/libraries/js)
