import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { page as renderPage, article, diary, shareMetadata } from "../worker/pages.mjs";

const template = await readFile("blog/index.html", "utf8");
const workerSource = await readFile("worker/index.mjs", "utf8");
const csp = workerSource.match(/"(default-src [^"]+)"/)?.[1];
assert.ok(csp, "production CSP found");
const tweet = '<blockquote class="twitter-tweet"><p lang="en" dir="ltr">just setting up my twttr</p>— jack (@jack) <a href="https://x.com/jack/status/20">March 21, 2006</a></blockquote><script async src="https://platform.x.com/widgets.js" charset="utf-8"></script>';
const youtube = '<iframe width="560" height="315" src="https://www.youtube.com/embed/jNQXAC9IVRw" title="YouTube video player" allowfullscreen></iframe>';
const entries = [
  { id: "newer", kind: "diary", slug: "newer", entry_date: "2026-11-03", title: "2026-11-03", body: "新しい日記です。" },
  { id: "older", kind: "diary", slug: "older", entry_date: "2026-11-02", title: "2026-11-02", body: `古い日記です。\n\n${tweet}\n\n${youtube}` },
];
const blogPost = { id: "embedcheck", kind: "blog", slug: "embed-check", title: "埋め込み確認", body: `記事です。\n\n${tweet}\n\n${youtube}\n\n後文。` };
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, origin);
    if (url.pathname.startsWith("/api/")) {
      res.setHeader("Content-Type", "application/json");
      if (url.pathname === "/api/blog/session") return res.end(JSON.stringify({ csrf: "test", isAdmin: false, emailNotifications: false, turnstileSiteKey: "fixture" }));
      if (req.method === "POST") { for await (const _part of req) { /* drain */ } return res.end(JSON.stringify({ liked: true, id: "comment", status: "approved" })); }
      return res.end(JSON.stringify({ likes: 0, liked: false, comments: [], isAdmin: false }));
    }
    if (/^\/(?:css|js|blog-ui)\/[a-z-]+\.(?:css|js)$/.test(url.pathname)) {
      res.setHeader("Content-Type", url.pathname.endsWith(".css") ? "text/css" : "text/javascript");
      return res.end(await readFile("." + url.pathname));
    }
    if (url.pathname.startsWith("/diary/") || url.pathname === "/blog/embed-check/") {
      const isBlog = url.pathname.startsWith("/blog/");
      const entry = entries.find((item) => url.pathname.includes(item.entry_date)) || entries[0];
      const main = isBlog ? article(blogPost) : diary(entry, entries);
      const response = await renderPage(
        { SITE_ORIGIN: origin, ASSETS: { fetch: async () => new Response(template) } },
        new Request(url),
        main,
        isBlog
          ? { script: "article", title: blogPost.title, slug: blogPost.slug, ...shareMetadata(blogPost, origin) }
          : { script: "diary", title: entry.entry_date + "の日記", canonical: "/diary/" + entry.entry_date + "/", ...shareMetadata(entry, origin) },
      );
      res.writeHead(response.status, { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": csp, "Referrer-Policy": "no-referrer" });
      return res.end(await response.text());
    }
    res.writeHead(404); res.end();
  } catch (error) {
    res.writeHead(500); res.end(String(error));
  }
});
let origin;
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: "msedge", headless: true });
const violations = [];
try {
  await mkdir(".local/review", { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
    if (["error", "warning"].includes(message.type())) console.log("console", message.type(), message.text());
  });
  page.on("requestfailed", (request) => console.log("requestfailed", request.url(), request.failure()?.errorText));
  page.on("pageerror", (error) => console.log("pageerror:", error.message));

  await page.goto(origin + "/blog/embed-check/");
  await page.locator(".article-body iframe.youtube-embed").waitFor({ timeout: 30000 });
  await page.locator('.article-body iframe[title="X Post"]').waitFor({ timeout: 30000 });
  const youtubeBox = await page.locator(".article-body iframe.youtube-embed").boundingBox();
  assert.ok(youtubeBox && youtubeBox.width > 300, `youtube width ${youtubeBox?.width}`);
  assert.ok(Math.abs(youtubeBox.height / youtubeBox.width - 9 / 16) < 0.05, `youtube aspect ${youtubeBox.height}/${youtubeBox.width}`);
  assert.equal(await page.locator(".article-body iframe.youtube-embed").getAttribute("referrerpolicy"), "strict-origin-when-cross-origin");
  assert.ok((await page.locator('.article-body iframe[title="X Post"]').getAttribute("src") || "").includes("platform.twitter.com/embed/Tweet.html"));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: ".local/review/embed-blog-1280.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: ".local/review/embed-blog-390.png", fullPage: true });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(origin + "/diary/");
  await page.waitForFunction(() => document.querySelector(".is-current time")?.getAttribute("datetime") === "2026-11-03");
  await page.locator('[data-diary-step="1"]').click();
  await page.waitForFunction(() => document.querySelector(".is-current time")?.getAttribute("datetime") === "2026-11-02");
  await page.locator('.is-current iframe[title="X Post"]').waitFor({ timeout: 30000 });
  assert.ok(await page.locator(".is-current iframe.youtube-embed").count());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: ".local/review/embed-diary-1280.png", fullPage: true });
  console.log("CSP violations:", violations);
  assert.deepEqual(violations, [], "no Content Security Policy violations");
  console.log("PASS X and YouTube embeds on Blog and after diary partial navigation, no CSP violations");
} finally {
  await browser.close();
  server.close();
}
