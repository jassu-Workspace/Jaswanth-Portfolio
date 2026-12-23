# Jaswanth Dangeti — Folio

Use Node 24.2 or newer. Run `npm start` and open http://127.0.0.1:3000.
The server loads the site files at startup. Restart it after edits.

## Messages

Run `npm run inbox` locally to read enquiries, newest first.
The form saves names, email addresses and messages in `data/inbox.sqlite`.
It sends no email notifications. The email link opens the visitor’s email client.
Vercel serves static files. Visitors can prepare a draft, then send it from their own email app. Only the Node server enables the SQLite form.

Keep the data directory private and persistent. Do not serve the repository with a generic file server.
Use the included Node server. It serves only the public assets listed in server.mjs.
Set HOST and PORT for your hosting environment. Use HTTPS on public deployments.
The server accepts five messages per socket IP per ten-minute window.
A reverse proxy shares its quota across visitors. Configure client rate limits at the proxy before public use.

## Analytics

`analytics.mjs` runs only on jaswanth.dpdns.org. It sends page views, scroll depth, pointer positions, active time per section, link labels and demo use to PostHog (EU).
It adds the country and city from `api/geo.mjs`. It sets no cookies and sends no typed text or link addresses.
Keep `autocapture` off. The contact draft link and the masking demo contain what a visitor typed.

Open `/?notrack` once in each browser that you want to exclude.
Tag shared links by channel and company: `/?utm_source=job_application&utm_campaign=acme`.

View the results at `/admin` on Vercel. The Node server does not serve this page. Add these settings to the Vercel project for Production, then redeploy:

- `ADMIN_PASSWORD`: 6 to 12 digits. The username can be anything. Keep a Vercel Firewall rate limit on `/admin` and `/api/admin`, because a short code is easy to guess without one.
- `POSTHOG_KEY`: a PostHog personal API key limited to this project, with only the Query Read permission.
- `POSTHOG_PROJECT_ID`: the number in the PostHog project settings.

To update the library, copy `dist/module.no-external.js` from the `posthog-js` package to `assets/analytics/posthog.mjs`. The current version is 1.467.9. Then run the browser checks.

## Checks

Run `npm test` for the SQLite and HTTP tests.
Browser checks require Playwright and Chrome. Set CHROME_PATH to the Chrome executable, then run `npm run test:browser`.
Tests use separate databases.

## Reproducing the evidence

Use Linux, Python 3.12+, Pillow 12.1.1, DejaVu Sans and llama.cpp build 13548 (18e1bd7e5). Download all five GGUF files from [Lightning OCR](https://github.com/jassu-Workspace/LightOCR-WeightSpace) with Git LFS. Use a trusted local llama-server executable on an isolated machine. The script uses loopback port 49817.

```sh
python3 evidence/ocr.py /path/to/llama-server /path/to/LightOCR-WeightSpace > normal.json
python3 evidence/ocr.py /path/to/llama-server /path/to/LightOCR-WeightSpace --stress > stress.json
```

Each run loads three versions sequentially on four CPU threads. A warmup precedes each version. The original run used a Core i7-1255U. The initial chat prompt produced empty content. Both reported tests use the same OCR prompt with thinking disabled. The main set extends a 12-slip pilot. The harder set was added after inspecting the main results. Each synthetic slip has one timed request. Treat the memory and timing results as observations on this machine. Normalization collapses whitespace and preserves case and punctuation. CER and WER divide total edit distance by total reference characters and words, respectively.

The [VeilSight scorer](https://github.com/jassu-Workspace/171-code/blob/7d3a67b27e16e2c4346daf59374f44643b4d7b8c/eval/score.py) reproduced the stored aggregate from 60 saved browser runs. Published rows omit the page contents. Precision counts predicted boxes touching a labeled box. Recall counts labeled items with a qualifying overlapping prediction. The prototype and the main branch use separate evaluations.

The face demo loads ONNX Runtime Web 1.31.1 (WASM only) and OpenCV Zoo YuNet 2023mar on click. It processes one bundled portrait. The [original implementation](https://github.com/jassu-Workspace/171-code/blob/7d3a67b27e16e2c4346daf59374f44643b4d7b8c/extension/src/vision/faces.ts) handles multiple detections. Notices are in assets/inference. Use an HTTP server for this demo.
