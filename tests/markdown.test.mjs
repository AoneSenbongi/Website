import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { article, diary, page } from "../worker/pages.mjs";

const post = { id: "test", kind: "blog", slug: "markdown", title: "表示例", entry_date: "2026-11-02", body: "## 小見出し\n\n**太字**と*斜体*\n\n- 項目\n\n> 引用\n\n`code`\n\n[リンク](https://example.com)" };
for (const preview of [false, true]) {
  test(`Blog and diary render Markdown in ${preview ? "preview" : "public"} pages`, () => {
    for (const html of [article(post, preview), diary(post, [post], preview)]) {
      for (const text of ["<h2>小見出し</h2>", "<strong>太字</strong>", "<em>斜体</em>", "<li>項目</li>", "<blockquote>", "<code>code</code>", 'href="https://example.com"']) assert.ok(html.includes(text), text);
    }
  });
}
test("Raw HTML and unsafe links cannot execute through Markdown", () => {
  const body = '<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[x](javascript:alert%281%29)\n\n[x](data:text/html;base64,PHNjcmlwdD4=)\n\n```html\n<script>sample</script>\n```';
  for (const html of [article({...post, body}, true), diary({...post, body}, [], true)]) {
    assert.doesNotMatch(html, /<script>|<img src=x|href="(?:javascript|data):/i);
    assert.ok(html.includes("&lt;script&gt;"));
  }
});
test("Plain text paragraphs, line breaks, and literal dollar signs survive", () => {
  const html = article({...post,body:"一行目\n二行目\n\n料金 $5 & $&"}, true);
  assert.match(html, /一行目<br>\n二行目/);
  assert.ok(html.includes("料金 $5 &amp; $&amp;"));
});

test("Spaced bold markers render in Blog and diary previews and public pages", () => {
  const body = "** 一つは成績による脚切りです． **\n\n平均評定は** 2.6 **。\n\n**片側 **と** 片側**と**　全角　**";
  for (const preview of [false, true]) {
    for (const html of [article({...post, body}, preview), diary({...post, body}, [], preview)]) {
      for (const text of ["一つは成績による脚切りです．", "2.6", "片側", "全角"])
        assert.ok(html.includes(`<strong>${text}</strong>`), text);
    }
  }
});

test("Spaced bold preserves code, escaped markers, and HTML safety", () => {
  const body = '`** 文字 **`\n\n```\n** 文字 **\n```\n\n\\*\\* 文字 \\*\\*\n\n** <script>x</script> **\n\n** [x](javascript:alert%281%29) **';
  const html = article({...post, body}, true);
  assert.ok(html.includes('<code>** 文字 **</code>'));
  assert.ok(html.includes('<code>** 文字 **\n</code>'));
  assert.ok(html.includes('<p>** 文字 **</p>'));
  assert.ok(html.includes('<strong>&lt;script&gt;x&lt;/script&gt;</strong>'));
  assert.doesNotMatch(html, /<script>|href="javascript:/);
});

test("Backslash commands render as inline LaTeX math in Blog and diary", () => {
  const body = "値は \\alpha + \\beta です。\\frac{1}{2} もあります。\\* はエスケープのまま。";
  for (const preview of [false, true]) {
    for (const html of [article({...post, body}, preview), diary({...post, body}, [], preview)]) {
      assert.match(html, /class="katex"/);
      assert.ok(html.includes("です。"), "Japanese text after the formula remains");
      assert.ok(html.includes("もあります。"));
      assert.ok(html.includes("はエスケープのまま。"));
      assert.ok(html.includes("\\alpha + \\beta"), "MathML keeps the formula source");
    }
  }
});

test("LaTeX input cannot inject markup, scripts, or links", () => {
  const body = "\\href{javascript:alert(1)}{x}\n\n\\text{<script>alert(1)</script>}\n\n\\alpha $5 & $&";
  const html = article({...post, body}, true);
  assert.doesNotMatch(html, /<script>|href="javascript:/i);
  assert.ok(html.includes("$5 &amp; $&amp;"));
});

test("Pasted note iframes render while the helper script stays inactive", () => {
  const body = `前の文。\n\n<iframe class="note-embed" src="https://note.com/embed/notes/n87f9ce040450" style="border: 0; display: block; max-width: 99%; width: 494px; padding: 0px; margin: 10px 0px; position: static; visibility: visible;" height="400"></iframe>\n<script async src="https://note.com/scripts/embed.js" charset="utf-8"></script>\n\n後の文。`;
  for (const preview of [false, true]) {
    for (const html of [article({...post, body}, preview), diary({...post, body}, [], preview)]) {
      assert.match(html, /<iframe class="note-embed" src="https:\/\/note\.com\/embed\/notes\/n87f9ce040450" height="200" style="height:200px"/);
      assert.doesNotMatch(html, /note\.com\/scripts\/embed\.js|<script|onerror=/i);
      assert.ok(html.includes("前の文。"));
      assert.ok(html.includes("後の文。"));
    }
  }
});
test("Iframes other than note embeds stay escaped", () => {
  const body = '<iframe src="https://evil.example/"></iframe>\n\n<iframe src="https://note.com.evil.example/embed/notes/n1"></iframe>\n\n<iframe src="https://note.com/embed/notes/n1" onload="alert(1)"></iframe>';
  const html = article({...post, body}, true);
  assert.ok(html.includes("&lt;iframe"));
  assert.doesNotMatch(html, /<iframe[^>]+evil\.example|<iframe[^>]+onload/i);
  assert.match(html, /<iframe class="note-embed" src="https:\/\/note\.com\/embed\/notes\/n1"/);
  assert.doesNotMatch(html, /<iframe[^>]+onload/i);
});
test("Pasted X embeds render as cleaned blockquotes with one widgets loader", () => {
  const one = '<blockquote class="twitter-tweet" data-theme="dark" data-width="550" data-align="center" data-conversation="none" data-cards="hidden" onload="alert(1)"><p lang="ja" dir="ltr">テスト <a href="https://example.com/@who">@who</a> &amp; 続き</p>— 山近 (@YamachikaSeiya) <a href="https://twitter.com/YamachikaSeiya/status/1234567890123456789?ref_src=twsrc%5Etfw">2026年11月26日</a></blockquote>\n<script async src="https://platform.twitter.com/widgets.js" charset="utf-8"></script>';
  const two = '<blockquote class="twitter-tweet"><p lang="en" dir="ltr">second</p>— jack (@jack) <a href="https://x.com/jack/status/20">March 21, 2006</a></blockquote><script async src="https://platform.x.com/widgets.js" charset="utf-8"></script>';
  const body = `前の文。\n\n${one}\n\n${two}\n\n後の文。`;
  for (const preview of [false, true]) {
    for (const html of [article({...post, body}, preview), diary({...post, body}, [], preview)]) {
      assert.match(html, /<div class="twitter-embed-frame"><blockquote class="twitter-tweet" data-theme="dark" data-align="center" data-conversation="none" data-cards="hidden" data-width="550">/);
      assert.ok(html.includes('<p lang="ja" dir="ltr">テスト @who &amp; 続き</p>'));
      assert.ok(html.includes('href="https://x.com/YamachikaSeiya/status/1234567890123456789"'));
      assert.ok(html.includes('href="https://x.com/jack/status/20"'));
      assert.equal((html.match(/<script async src="https:\/\/platform\.x\.com\/widgets\.js"/g) || []).length, 1);
      assert.doesNotMatch(html, /onload=|platform\.twitter\.com\/widgets\.js|ref_src=/i);
      assert.ok(html.includes("前の文。"));
      assert.ok(html.includes("後の文。"));
    }
  }
});
test("Blockquotes and iframes other than X embeds stay escaped", () => {
  const body = '<blockquote class="other"><p>x</p><a href="https://x.com/jack/status/20">status</a></blockquote>\n\n<blockquote class="twitter-tweet"><p>x</p><a href="https://evil.example/jack/status/20">status</a></blockquote>\n\n<blockquote class="twitter-tweet"><p>x</p><a href="https://x.com.evil.example/jack/status/20">status</a></blockquote>\n\n<iframe src="https://platform.twitter.com/embed/Tweet.html?id=20"></iframe>';
  const html = article({...post, body}, true);
  assert.ok(html.includes("&lt;blockquote"));
  assert.ok(html.includes("&lt;iframe"));
  assert.doesNotMatch(html, /<blockquote class="twitter-tweet"|<iframe[^>]+platform\.twitter/i);
});
test("Pasted embeds from major providers render as cleaned embeds", () => {
  const spotifyId = "4uLU6hMCjMI75M1A2tKUQC";
  const body = [
    '<iframe width="560" height="315" src="https://www.youtube.com/embed/dQw4w9WgXcQ?si=tracking123" title="YouTube video player" frameborder="0" allow="autoplay; encrypted-media" onload="alert(1)" allowfullscreen></iframe>',
    '<iframe src="https://player.vimeo.com/video/123456789?h=0123456789abcdef0123456789abcdef" width="640" height="360" frameborder="0" allowfullscreen></iframe>',
    `<iframe src="https://open.spotify.com/embed/track/${spotifyId}?utm_source=generator" width="100%" height="352" frameborder="0" allowfullscreen></iframe>`,
    '<iframe width="100%" height="166" scrolling="no" frameborder="no" src="https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fsome-user%2Fsome-track&color=%23ff5500&autoplay=false"></iframe>',
    '<iframe frameborder="0" width="480" height="270" src="https://www.dailymotion.com/embed/video/x8abc12" allowfullscreen></iframe>',
    '<blockquote class="instagram-media" data-instgrm-permalink="https://www.instagram.com/reel/Cabc123_-XY/"><div><a href="https://www.instagram.com/reel/Cabc123_-XY/?utm_source=ig_web">Instagram</a></div></blockquote><script async src="//www.instagram.com/embed.js"></script>',
    '<blockquote class="tiktok-embed" cite="https://www.tiktok.com/@some.user/video/7123456789012345678" data-video-id="7123456789012345678"><section><a target="_blank" href="https://www.tiktok.com/@some.user/video/7123456789012345678">@some.user</a></section></blockquote><script async src="https://www.tiktok.com/embed.js"></script>',
    '<p class="codepen" data-height="300" data-default-tab="html,result" data-slug-hash="AbCdEf1" data-user="some-user" style="height:300px"><span>See the Pen <a href="https://codepen.io/some-user/pen/AbCdEf1">Test</a> on CodePen.</span></p><script async src="https://static.codepen.io/assets/embed/ei.js"></script>',
  ].join("\n\n");
  for (const preview of [false, true]) {
    for (const html of [article({...post, body}, preview), diary({...post, body}, [], preview)]) {
      assert.ok(html.includes('<div class="video-embed-frame embed-frame"><iframe class="youtube-embed" src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"'));
      assert.match(html, /<iframe class="youtube-embed"[^>]*referrerpolicy="strict-origin-when-cross-origin"/);
      assert.match(html, /<iframe class="spotify-embed"[^>]*referrerpolicy="strict-origin-when-cross-origin"/);
      assert.ok(html.includes('src="https://player.vimeo.com/video/123456789?h=0123456789abcdef0123456789abcdef"'));
      assert.ok(html.includes(`src="https://open.spotify.com/embed/track/${spotifyId}" height="352" style="height:352px"`));
      assert.ok(html.includes('src="https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fsome-user%2Fsome-track&visual=true" height="166"'));
      assert.ok(html.includes('src="https://www.dailymotion.com/embed/video/x8abc12"'));
      assert.ok(html.includes('<blockquote class="instagram-media" data-instgrm-permalink="https://www.instagram.com/reel/Cabc123_-XY/" data-instgrm-version="14">'));
      assert.ok(html.includes('<blockquote class="tiktok-embed" cite="https://www.tiktok.com/@some.user/video/7123456789012345678" data-video-id="7123456789012345678">'));
      assert.ok(html.includes('<p class="codepen" data-height="300" data-default-tab="html,result" data-slug-hash="AbCdEf1" data-user="some-user">'));
      for (const loader of ["https://www.instagram.com/embed.js", "https://www.tiktok.com/embed.js", "https://static.codepen.io/assets/embed/ei.js"])
        assert.equal((html.match(new RegExp(loader.replaceAll(".", "\\."), "g")) || []).length, 1, loader);
      assert.doesNotMatch(html, /onload=|tracking123|utm_source|%23ff5500/i);
    }
  }
});
test("Bare supported post and track URLs on their own line become embeds", () => {
  const body = [
    "https://youtu.be/dQw4w9WgXcQ?si=tracking123",
    "https://x.com/jack/status/20",
    "https://www.instagram.com/p/Cabc123_-XY/",
    "https://www.tiktok.com/@some.user/video/7123456789012345678",
    "https://open.spotify.com/album/4uLU6hMCjMI75M1A2tKUQC",
    "https://soundcloud.com/some-user/some-track",
    "https://codepen.io/some-user/pen/AbCdEf1",
    "https://vimeo.com/123456789",
  ].join("\n\n");
  const html = article({...post, body}, true);
  assert.ok(html.includes('src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"'));
  assert.ok(html.includes('<blockquote class="twitter-tweet">'));
  assert.ok(html.includes('data-instgrm-permalink="https://www.instagram.com/p/Cabc123_-XY/"'));
  assert.ok(html.includes('data-video-id="7123456789012345678"'));
  assert.ok(html.includes('src="https://open.spotify.com/embed/album/4uLU6hMCjMI75M1A2tKUQC" height="352"'));
  assert.ok(html.includes('src="https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fsome-user%2Fsome-track&visual=true" height="166"'));
  assert.ok(html.includes('data-slug-hash="AbCdEf1" data-user="some-user"'));
  assert.ok(html.includes('src="https://player.vimeo.com/video/123456789"'));
  assert.doesNotMatch(html, /tracking123/);
  const inline = article({...post, body: "詳しくは https://x.com/jack/status/20 を見てください。"}, true);
  assert.ok(inline.includes("https://x.com/jack/status/20"));
  assert.doesNotMatch(inline, /<blockquote class="twitter-tweet">/);
});
test("Shared draft articles use keyed media and omit reactions and navigation links", () => {
  const key = "k".repeat(43);
  const photo = "a".repeat(32) + ".jpg";
  const bodyPhoto = "b".repeat(32) + ".png";
  const html = article({...post, photo, body: `本文 ![写真](/media/${bodyPhoto})`}, false, key, true);
  assert.match(html, new RegExp(`src="/media/${photo}\\?key=${key}"`));
  assert.match(html, new RegExp(`/media/${bodyPhoto}\\?key=${key}`));
  assert.match(html, /class="journal-tabs"/);
  assert.doesNotMatch(html, /article-end|article-diary-link|data-slug=/);
});
test("KaTeX positioning styles survive the page template cleanup", async () => {
  const template = await readFile(new URL("../blog/index.html", import.meta.url), "utf8");
  const env = { SITE_ORIGIN: "https://yamachikaseiya.com", ASSETS: { fetch: async () => new Response(template) } };
  const body = "下付き \\alpha_1 と上付き \\alpha^2。";
  for (const preview of [false, true]) {
    const html = await (await page(env, new Request("https://yamachikaseiya.com/blog/example/"), article({...post, body}, preview), { preview })).text();
    assert.match(html, /class="msupsub"/);
    assert.match(html, /style="top:-/);
  }
});

test("Author HTML mixes with Markdown in article and diary bodies", () => {
  const body = [
    '<details open>',
    '<summary><ruby>漢字<rt>かんじ</rt></ruby></summary>',
    '**太字**と<mark>強調</mark>、H<sub>2</sub>O',
    '<div style="text-align: center"><span style="color: #b22; font-size: 1.2em">赤</span></div>',
    '</details>',
    '<table><tr><td>項目</td></tr></table>',
  ].join("\n");
  for (const preview of [false, true]) {
    for (const html of [article({...post,body}, preview), diary({...post,body}, [], preview)]) {
      assert.ok(html.includes('<details open="open"><summary><ruby>漢字<rt>かんじ</rt></ruby></summary>'));
      assert.ok(html.includes('<strong>太字</strong>と<mark>強調</mark>、H<sub>2</sub>O'));
      assert.ok(html.includes('<div style="text-align:center"><span style="color:#b22;font-size:1.2em">赤</span></div></details>'));
      assert.ok(html.includes('<table><tr><td>項目</td></tr></table>'));
    }
  }
});

test("Only permitted author attributes and styles are emitted", () => {
  const body = '<span onclick="run()" style="color:red;position:fixed;background-color:url(x)">色</span> <a href="javascript:run()">無効</a> <a href="https://example.com">有効</a>\n\n</div>\n<details>本文';
  const html = article({...post,body}, true);
  assert.ok(html.includes('<span style="color:red">色</span> <a>無効</a> <a href="https://example.com">有効</a>'));
  assert.ok(html.includes('&lt;/div&gt;'));
  assert.ok(html.includes('<details>本文</details>'));
});

test("Markdown examples preserve markup and provider URLs as text", () => {
  const body = '`<mark>例</mark>`\n\n`<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"></iframe>`\n\n~~~html\n<details>\nhttps://youtu.be/dQw4w9WgXcQ\n</details>\n~~~';
  const html = article({...post,body}, true);
  assert.ok(html.includes('<code>&lt;mark&gt;例&lt;/mark&gt;</code>'));
  assert.ok(html.includes('<code>&lt;iframe'));
  assert.ok(html.includes('&lt;details&gt;\nhttps://youtu.be/dQw4w9WgXcQ\n&lt;/details&gt;'));
  assert.doesNotMatch(html, /<iframe/);
});

test("YouTube keeps validated playback offsets and drops unrelated parameters", () => {
  for (const [body, start] of [
    ["https://youtu.be/dQw4w9WgXcQ?t=90&si=tracking", 90],
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1h2m3s", 3723],
    ['<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ?si=tracking&amp;start=45"></iframe>', 45],
    ["https://youtu.be/dQw4w9WgXcQ?t=-1", 0],
  ]) {
    const html = article({...post,body}, true);
    assert.ok(html.includes('src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ' + (start ? "?start=" + start : "") + '"'));
    assert.doesNotMatch(html, /tracking/);
  }
});

test("SoundCloud widgets retain API track and playlist URLs", () => {
  for (const kind of ["tracks", "playlists"]) {
    const target = encodeURIComponent("https://api.soundcloud.com/" + kind + "/123456");
    const body = '<iframe src="https://w.soundcloud.com/player/?url=' + target + '&amp;color=red"></iframe>';
    const html = diary({...post,body}, [], true);
    assert.ok(html.includes("player/?url=" + target + '&visual=true" height="' + (kind === "tracks" ? 166 : 450) + '"'));
  }
  const body = "https://api.soundcloud.com/tracks/not-a-number";
  assert.doesNotMatch(article({...post,body}, true), /class="soundcloud-embed"/);
});
