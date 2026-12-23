import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
import { createApp } from "../server.mjs";
const message = {
  name: "Jan O'Neill",
  email: "jan@example.org",
  message: "Let's discuss your browser project.",
};
async function fixture(t) {
  const db = new DatabaseSync(":memory:");
  const app = createApp(db);
  app.listen(0, "127.0.0.1");
  await once(app, "listening");
  t.after(() => {
    app.close();
    db.close();
  });
  const url = "http://127.0.0.1:" + app.address().port;
  const send = (data, headers = {}) =>
    fetch(url + "/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: typeof data === "string" ? data : JSON.stringify(data),
    });
  return { url, send, db };
}
test("only public files are served", async (t) => {
  const { url } = await fixture(t);
  for (const file of [
    "/server.mjs",
    "/.env",
    "/data/inbox.sqlite",
    "/api/contact",
    "/assets/../server.mjs",
    "/docs/folio.zip",
  ]) {
    assert.equal((await fetch(url + file)).status, 404);
  }
  assert.equal(
    (await fetch(url + "/assets/resume.pdf")).headers.get("content-type"),
    "application/pdf",
  );
  assert.match((await fetch(url)).headers.get("content-security-policy"), /default-src 'self'/);
});
test("both hosts send the same security policy", async (t) => {
  const { url } = await fixture(t);
  const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url)));
  const policy = config.headers[0].headers.find((h) => h.key === "Content-Security-Policy").value;
  assert.equal((await fetch(url)).headers.get("content-security-policy"), policy);
  assert.match(policy, /connect-src 'self' https:\/\/eu\.i\.posthog\.com;/);
  assert.match(policy, /script-src 'self' 'wasm-unsafe-eval';/);
});
test("serves the analytics files", async (t) => {
  const { url } = await fixture(t);
  for (const file of [
    "/analytics.mjs",
    "/assets/analytics/posthog.mjs",
    "/assets/analytics/posthog-license.txt",
  ])
    assert.equal((await fetch(url + file)).status, 200, file);
});
test("stores messages without echoing private data and limits repeated submissions", async (t) => {
  const { db, send } = await fixture(t);
  const response = await send(message);
  assert.equal(response.status, 201);
  assert(!(await response.text()).includes(message.email));
  assert.deepEqual({ ...db.prepare("SELECT name,email,message FROM messages").get() }, message);
  for (let i = 1; i < 5; i++) assert.equal((await send(message)).status, 201);
  assert.equal((await send(message, { "x-forwarded-for": "203.0.113.12" })).status, 429);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM messages").get().n, 5);
});
test("rejects malformed and cross-site submissions without writing", async (t) => {
  const { db, send } = await fixture(t);
  for (const body of [
    "{",
    null,
    {},
    { ...message, email: "@" },
    { ...message, name: " " },
    { ...message, message: "a".repeat(2001) },
  ])
    assert.equal((await send(body)).status, 400);
  assert.equal((await send(message, { "content-type": "text/plain" })).status, 415);
  assert.equal((await send(message, { "sec-fetch-site": "cross-site" })).status, 403);
  assert.equal((await send("a".repeat(17000))).status, 413);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM messages").get().n, 0);
});
test("an enquiry remains available after the server closes", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "folio-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "test.sqlite");
  const db = new DatabaseSync(file);
  const server = createApp(db).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const res = await fetch("http://127.0.0.1:" + server.address().port + "/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(message),
    });
    assert.equal(res.status, 201);
  } finally {
    server.close();
    db.close();
  }
  const reopened = new DatabaseSync(file, { readOnly: true });
  try {
    assert.equal(reopened.prepare("SELECT message FROM messages").get().message, message.message);
  } finally {
    reopened.close();
  }
});
