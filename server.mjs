import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".mjs": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".onnx": "application/octet-stream",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
  ".py": "text/plain; charset=utf-8",
  ".js": "text/javascript",
  ".pdf": "application/pdf",
  ".svg": "image/svg+xml",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
};
const files = [
  "index.html",
  "folio.css",
  "style.css",
  "app.js",
  "analytics.mjs",
  "assets/analytics/posthog.mjs",
  "assets/analytics/posthog-license.txt",
  "evidence/stress.json",
  "evidence/ocr.py",
  "assets/inference/face.mjs",
  "assets/inference/ort-license.txt",
  "assets/inference/ort-notices.txt",
  "assets/inference/ort-wasm-simd-threaded.mjs",
  "assets/inference/ort-wasm-simd-threaded.wasm",
  "assets/inference/ort.wasm.min.mjs",
  "assets/inference/yunet-license.txt",
  "assets/inference/yunet.onnx",

  "evidence/results.json",
  "evidence/veilsight.json",
  "assets/jd.svg",
  "assets/vaani.jpeg",
  "assets/preview.jpeg",
  "assets/resume.pdf",
  "assets/evals.png",
  "assets/teams.png",
  "assets/claude101.png",
  "assets/fluency.png",
  "assets/caveat.woff2",
  "assets/DMSans-latin-variable.woff2",
  ...[1, 2, 3, 4].map((n) => "assets/" + n + ".jpeg"),
];
const limit = 16384;

function valid(text, max) {
  return (
    typeof text === "string" &&
    text.trim().length > 0 &&
    text.length <= max &&
    !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)
  );
}
export function createApp(db) {
  const assets = new Map(
    files.map((file) => ["/" + file, readFileSync(join(import.meta.dirname, file))]),
  );
  // Only the Node server provides a persistent contact inbox.
  const html = assets.get("/index.html").toString("utf8");
  assets.set(
    "/index.html",
    Buffer.from(html.replace('id="contact-form"', 'id="contact-form" data-inbox')),
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP, name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL)",
  );
  const save = db.prepare("INSERT INTO messages(name,email,message) VALUES (?,?,?)");
  const counts = new Map();
  const server = createServer(
    { requestTimeout: 15000, headersTimeout: 10000 },
    async (req, res) => {
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' https://eu.i.posthog.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      );
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "no-referrer");
      const route = req.url.split("?")[0];
      const file = route === "/" ? "/index.html" : route;
      if ((req.method === "GET" || req.method === "HEAD") && assets.has(file)) {
        const bytes = assets.get(file);
        res.writeHead(200, {
          "Content-Type": types[extname(file)],
          "Content-Length": bytes.length,
        });
        return res.end(req.method === "HEAD" ? undefined : bytes);
      }
      const reply = (status) => {
        res.writeHead(status, { "Cache-Control": "no-store" });
        res.end();
      };
      if (req.method !== "POST" || route !== "/api/contact") return reply(404);
      if (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin")
        return reply(403);
      if (req.headers["content-type"]?.split(";")[0].trim() !== "application/json")
        return reply(415);
      if (Number(req.headers["content-length"]) > limit) return reply(413);
      const ip = req.socket.remoteAddress;
      if ((counts.get(ip) || 0) >= 5 || counts.size >= 10000) return reply(429);
      let data;
      try {
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > limit) return reply(413);
          chunks.push(chunk);
        }
        data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
      } catch {
        return reply(400);
      }
      const { name, email, message } = data ?? {};
      if (
        !valid(name, 80) ||
        !valid(email, 254) ||
        !valid(message, 2000) ||
        !/^\S+@[^\s@]+\.[^\s@]+$/.test(email) ||
        email.indexOf("@") !== email.lastIndexOf("@")
      )
        return reply(400);
      const count = counts.get(ip) || 0;
      if (count >= 5) return reply(429);
      try {
        save.run(name.trim(), email, message.trim());
      } catch {
        return reply(503);
      }
      counts.set(ip, count + 1);
      reply(201);
    },
  );
  const timer = setInterval(() => counts.clear(), 600000).unref();
  server.on("close", () => clearInterval(timer));
  return server;
}

if (import.meta.main) {
  const dir = join(import.meta.dirname, "data");
  process.umask(0o077);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, "inbox.sqlite"));
  const server = createApp(db);
  if (process.argv[2] === "inbox") {
    for (const row of db.prepare("SELECT * FROM messages ORDER BY id DESC").iterate())
      console.log(JSON.stringify(row));
    db.close();
  } else {
    const port = Number(process.env.PORT || 3000);
    const host = process.env.HOST || "127.0.0.1";
    server.listen(port, host, () =>
      console.log("Folio listening on http://" + host + ":" + server.address().port),
    );
  }
}
