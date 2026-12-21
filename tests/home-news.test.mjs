import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import app from "../worker/index.mjs";

for (const path of ["/", "/en/"]) test("News follows blog publication " + path, async () => {
  const db = new DatabaseSync(":memory:");
  for (const name of ["0001_blog", "0002_diary", "0003_share"])
    db.exec(readFileSync("migrations/" + name + ".sql", "utf8"));
  const template = readFileSync("." + path + "index.html", "utf8");
  const env = {
    SITE_ORIGIN: "https://example.org",
    ASSETS: { fetch: () => new Response(template, {headers: {etag: "static"}}) },
    DB: { prepare: sql => ({ bind: () => ({ all: () => ({ results: db.prepare(sql).all() }) }) }) },
  };
  const home = () => app.fetch(new Request(env.SITE_ORIGIN + path), env);
  const insert = db.prepare("INSERT INTO posts(id,slug,title,body,status,created_at,updated_at,published_at,kind) VALUES(?,?,?,'',?,1,1,?,?)");
  const time = Date.parse("2026-12-14T15:00:00Z");
  insert.run("1","sample","<test> & $&","draft",time,"blog");
  insert.run("2","journal","Diary title","published",time,"diary");
  assert.ok(!(await (await home()).text()).includes("/blog/sample/"));
  db.exec("UPDATE posts SET status='published' WHERE id='1'");
  const response = await home();
  assert.equal(response.headers.has("etag"), false);
  const html = await response.text();
  assert.ok(html.includes("&lt;test&gt; &amp; $&amp;"));
  assert.ok(!html.includes("Diary title"));
  assert.equal(html.split("/blog/sample/").length, 2);
  const dates = [...html.matchAll(/class="news-date" datetime="([^"]+)"/g)].map(m => m[1]);
  const manualDates = [...template.matchAll(/class="news-date" datetime="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(dates, [...manualDates, "2026-12-15"].sort().reverse());
  assert.equal(html.split('class="news-archive"')[0].split('class="news-date"').length, 4);
  db.exec("UPDATE posts SET status='draft' WHERE id='1'");
  assert.equal(await (await home()).text(), template);
  db.close();
  assert.equal(await (await home()).text(), template);
});
