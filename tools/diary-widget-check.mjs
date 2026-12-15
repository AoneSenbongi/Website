import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { diary, page } from "../worker/pages.mjs";

// Stub provider scripts so repeated executions are observable without third-party traffic.
const origin = "https://diary.test";
const template = await readFile("blog/index.html", "utf8");
const env = { SITE_ORIGIN: origin, ASSETS: { fetch: async () => new Response(template) } };
const body = [
  '<details><summary>見出し</summary><mark style="color:red">**本文**</mark></details>',
  "https://x.com/jack/status/20",
  "https://www.instagram.com/p/Cabc123_-XY/",
  "https://www.tiktok.com/@some.user/video/7123456789012345678",
  "https://codepen.io/some-user/pen/AbCdEf1",
].join("\n\n");
const entries = ["03","02","01"].map(id => ({
  id, slug: "entry-" + id, kind: "diary", entry_date: "2026-11-" + id, body,
}));
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const tab = await browser.newPage();
  tab.setDefaultTimeout(6000);
  const errors = [];
  tab.on("pageerror", e => errors.push(e.message));
  await tab.route("**/*", async route => {
    const url = new URL(route.request().url());
    const send = (contentType, body) => route.fulfill({ contentType, body });
    if (url.origin !== origin) {
      if (route.request().resourceType() !== "script") return send("text/html", "");
      return send("text/javascript", `
        window.calls ??= {};
        var host = document.currentScript.src;
        window.calls[host] = (window.calls[host] || 0) + 1;
        if (host.includes("platform.x.com")) window.twttr = { widgets: { load() { window.xRefresh = true; } } };
        if (host.includes("instagram.com")) window.instgrm = { Embeds: { process() { window.igRefresh = true; } } };
      `);
    }
    if (url.pathname.startsWith("/diary/")) {
      const entry = entries.find(e => url.pathname.includes(e.entry_date)) || entries[0];
      const result = await page(env, new Request(url), diary(entry, entries), { script: "diary", title: entry.entry_date });
      return send("text/html", await result.text());
    }
    if (/^\/blog-ui\/[a-z-]+\.js$/.test(url.pathname))
      return send("text/javascript", await readFile("." + url.pathname, "utf8"));
    if (url.pathname.startsWith("/api/")) return send("application/json", '{"comments":[],"likes":0}');
    return route.fulfill({ status: 404 });
  });
  await tab.goto(origin + "/diary/");
  const current = tab.locator(".is-current");
  await current.locator("summary").click();
  assert.equal(await current.locator("mark strong").innerText(), "本文");
  assert.equal(await current.locator("mark").evaluate(el => getComputedStyle(el).color), "rgb(255, 0, 0)");
  for (const [step,id] of [[1,"02"],[1,"01"],[-1,"02"],[-1,"03"]]) {
    await tab.locator('[data-diary-step="' + step + '"]').click();
    await tab.locator('main[data-slug="entry-' + id + '"]').waitFor();
    assert.equal(await current.locator('iframe[src^="https://www.tiktok.com/embed/v2/"]').count(), 1);
    assert.equal(await current.locator('iframe[src^="https://codepen.io/some-user/embed/"]').count(), 1);
  }
  assert.deepEqual(await tab.evaluate(() => Object.values(window.calls)), [1,1,1,1]);
  assert.ok(await tab.evaluate(() => window.xRefresh && window.igRefresh));
  assert.deepEqual(errors, []);
  console.log("PASS author HTML and diary widget lifecycle");
} finally {
  await browser.close();
}
