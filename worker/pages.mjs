import { installBodyHtml } from "./body-html.mjs";
import MarkdownIt from "markdown-it";
import katex from "katex";

const markdown = new MarkdownIt({ html: false, breaks: true });
installBodyHtml(markdown);
const latexChar = /[A-Za-z0-9+\-/=()[\]|!?,.:;'~^_%]/;
const wideChar = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/;
function scanLatex(src, pos, posMax) {
  if (src[pos] !== "\\" || !/[A-Za-z]/.test(src[pos + 1] || "")) return -1;
  let i = pos + 1;
  while (i < posMax && /[A-Za-z]/.test(src[i])) i++;
  while (i < posMax) {
    const ch = src[i];
    if (ch === "\n" || wideChar.test(ch)) break;
    if (ch === "\\") {
      if (!/[A-Za-z]/.test(src[i + 1] || "")) break;
      i += 2;
      while (i < posMax && /[A-Za-z]/.test(src[i])) i++;
      continue;
    }
    if (ch === "{" || ch === "}" || latexChar.test(ch) || /\s/.test(ch)) {
      i++;
      continue;
    }
    break;
  }
  while (i > pos && /\s/.test(src[i - 1])) i--;
  return i > pos + 1 ? i : -1;
}
// A backslash followed by a command name starts inline LaTeX math. Other backslashes remain Markdown escapes.
markdown.inline.ruler.before("escape", "latex_math", (state, silent) => {
  const end = scanLatex(state.src, state.pos, state.posMax);
  if (end < 0) return false;
  if (!silent) {
    let html;
    try {
      html = katex.renderToString(state.src.slice(state.pos, end), {
        throwOnError: false,
        strict: "ignore",
        trust: false,
      });
    } catch {
      return false;
    }
    state.push("html_inline", "", 0).content = html;
  }
  state.pos = end;
  return true;
});
// A pasted note iframe is restored as a clean iframe. Its helper script and every other tag stay inactive.
const noteScriptPattern =
  /<script\b[^>]*\bsrc\s*=\s*["']https:\/\/note\.com\/scripts\/embed\.js["'][^>]*>\s*<\/script>/gi;
const noteIframePattern = /<iframe\b([^>]*)>\s*<\/iframe>/gi;
const noteIframeLinePattern = /^[ \t]*<iframe\b([^>]*)>\s*<\/iframe>[ \t]*$/gim;
function parseAttributes(attributes) {
  const attrs = {};
  for (const match of attributes.matchAll(
    /([a-z][a-z-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
  ))
    attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? "";
  return attrs;
}
function noteEmbed(attributes) {
  const attrs = parseAttributes(attributes);
  const id =
    /^https:\/\/note\.com\/embed\/notes\/([a-z0-9]+)\/?$/i.exec(attrs.src || "")?.[1];
  if (!id) return null;
  const height = Number.parseInt(attrs.height ?? "", 10);
  const requested = Number.isInteger(height) && height >= 120 && height <= 2000 ? height : 400;
  // note's card is about 200px tall; a fixed 400px iframe leaves a card-sized gap below it.
  return { id, height: Math.min(requested, 200) };
}
const twitterScriptPattern =
  /<script\b[^>]*\bsrc\s*=\s*["']https:\/\/(?:platform\.twitter\.com|platform\.x\.com)\/widgets\.js["'][^>]*>\s*<\/script>/gi;
const twitterBlockquotePattern = /<blockquote\b([^>]*)>([\s\S]*?)<\/blockquote>/gi;
function decodeEmbedText(value) {
  return String(value ?? "")
    .replace(/<br\b[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (whole, entity) => {
      const lower = entity.toLowerCase();
      const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
      if (lower in named) return named[lower];
      const code = lower.startsWith("#x")
        ? Number.parseInt(lower.slice(2), 16)
        : Number.parseInt(lower.slice(1), 10);
      try {
        return Number.isInteger(code) && code >= 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : whole;
      } catch {
        return whole;
      }
    })
    .replace(/\s+/g, " ")
    .trim();
}
function twitterEmbed(attributes, inner) {
  const attrs = parseAttributes(attributes);
  if (!(attrs.class || "").split(/\s+/).includes("twitter-tweet")) return null;
  let screen = "", id = "", dateText = "";
  for (const match of inner.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const url = /^https:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/([A-Za-z0-9_]{1,15})\/status(?:es)?\/(\d+)(?:[/?#][^"']*)?$/i.exec(match[1].trim());
    if (!url) continue;
    [, screen, id] = url;
    dateText = decodeEmbedText(match[2]);
    break;
  }
  if (!id) return null;
  const pMatch = /<p\b([^>]*)>([\s\S]*?)<\/p>/i.exec(inner);
  const text = pMatch ? decodeEmbedText(pMatch[2]) : "";
  let author = "";
  if (pMatch) {
    const after = inner.slice(pMatch.index + pMatch[0].length);
    const authorEnd = after.search(/<a\b/i);
    author = decodeEmbedText(authorEnd >= 0 ? after.slice(0, authorEnd) : after);
  }
  const validLang = (value) => (/^[a-z]{2}(?:-[A-Za-z]{2})?$/.test(value || "") ? value : "");
  const pLang = pMatch ? validLang(parseAttributes(pMatch[1]).lang) : "";
  const lang = validLang(attrs["data-lang"]) || pLang;
  const options = [];
  const allowed = {
    "data-theme": ["light", "dark"],
    "data-align": ["center", "left", "right"],
    "data-conversation": ["all", "none"],
    "data-cards": ["hidden", "visible"],
  };
  for (const [name, values] of Object.entries(allowed))
    if (values.includes(attrs[name])) options.push(`${name}="${attrs[name]}"`);
  if (lang && validLang(attrs["data-lang"])) options.push(`data-lang="${lang}"`);
  const width = /^\d+$/.test(attrs["data-width"] || "") ? Number(attrs["data-width"]) : NaN;
  if (Number.isInteger(width) && width >= 250 && width <= 550) options.push(`data-width="${width}"`);
  const href = `https://x.com/${screen}/status/${id}`;
  const dir = /^(ar|fa|he|ur)(?:-|$)/i.test(lang) ? "rtl" : "ltr";
  const fallback = `${text ? `<p${lang ? ` lang="${lang}"` : ""} dir="${dir}">${escape(text)}</p>` : ""}${author ? `${escape(author)} ` : ""}<a href="${href}">${escape(dateText || href)}</a>`;
  return `<blockquote class="twitter-tweet"${options.length ? ` ${options.join(" ")}` : ""}>${fallback}</blockquote>`;
}
const instagramScriptPattern =
  /<script\b[^>]*\bsrc\s*=\s*["'](?:https:)?\/\/(?:www\.)?instagram\.com\/embed\.js["'][^>]*>\s*<\/script>/gi;
const tiktokScriptPattern =
  /<script\b[^>]*\bsrc\s*=\s*["']https:\/\/(?:www\.)?tiktok\.com\/embed\.js["'][^>]*>\s*<\/script>/gi;
const codepenScriptPattern =
  /<script\b[^>]*\bsrc\s*=\s*["']https:\/\/static\.codepen\.io\/assets\/embed\/ei\.js["'][^>]*>\s*<\/script>/gi;
const embedLoaderScriptPatterns = [
  twitterScriptPattern,
  instagramScriptPattern,
  tiktokScriptPattern,
  codepenScriptPattern,
];
const embedLoaders = {
  x: '<script async src="https://platform.x.com/widgets.js" charset="utf-8"></script>',
  instagram: '<script async src="https://www.instagram.com/embed.js" charset="utf-8"></script>',
  tiktok: '<script async src="https://www.tiktok.com/embed.js" charset="utf-8"></script>',
  codepen: '<script async src="https://static.codepen.io/assets/embed/ei.js" charset="utf-8"></script>',
};
const codepenParagraphPattern = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
function heightValue(attrs, fallback, min, max) {
  const height = Number.parseInt(attrs?.height ?? "", 10);
  return Number.isInteger(height) && height >= min && height <= max ? height : fallback;
}
function sizedIframe(className, src, title, height, extra = "") {
  return `<iframe class="${className}" src="${src}"${height ? ` height="${height}" style="height:${height}px"` : ""} loading="lazy" title="${title}" referrerpolicy="strict-origin-when-cross-origin"${extra}></iframe>`;
}
function embedUrl(src) {
  try {
    const url = new URL(src);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}
function pathSegments(url) {
  return url.pathname.split("/").filter(Boolean);
}
function youtubeStart(url) {
  const params = url.searchParams;
  const raw = params.get("start") ?? params.get("t") ?? new URLSearchParams(url.hash.slice(1)).get("t");
  if (!raw) return 0;
  if (/^\d{1,8}$/.test(raw)) return Number(raw);
  const parts = /^(?:(\d{1,4})h)?(?:(\d{1,6})m)?(?:(\d{1,8})s)?$/i.exec(raw);
  return parts ? Number(parts[1] || 0) * 3600 + Number(parts[2] || 0) * 60 + Number(parts[3] || 0) : 0;
}
function youtubeEmbed(id, url) {
  const start = youtubeStart(url);
  if (!/^[\w-]{11}$/.test(id || "")) return null;
  return {
    key: "youtube",
    frame: "video-embed-frame embed-frame",
    html: `<iframe class="youtube-embed" src="https://www.youtube-nocookie.com/embed/${id}${start ? "?start=" + start : ""}" title="YouTubeの埋め込み" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`,
  };
}
function youtubeIdFromUrl(url) {
  const host = url.hostname.toLowerCase();
  const segments = pathSegments(url);
  let id = "";
  if (host === "youtu.be") id = segments[0] || "";
  else if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"].includes(host)) {
    if (segments[0] === "watch") id = url.searchParams.get("v") || "";
    else if (["embed", "shorts", "live"].includes(segments[0])) id = segments[1] || "";
  }
  return /^[\w-]{11}$/.test(id) ? id : null;
}
function vimeoEmbed(id, hash = "") {
  if (!/^\d+$/.test(id || "")) return null;
  const validHash = /^[A-Za-z0-9_-]{6,64}$/.test(hash || "") ? hash : "";
  return {
    key: "vimeo",
    frame: "video-embed-frame embed-frame",
    html: `<iframe class="vimeo-embed" src="https://player.vimeo.com/video/${id}${validHash ? `?h=${validHash}` : ""}" title="Vimeoの埋め込み" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`,
  };
}
function vimeoFromUrl(url) {
  const segments = pathSegments(url);
  if (url.hostname.toLowerCase() === "player.vimeo.com") {
    if (segments[0] !== "video") return null;
    return vimeoEmbed(segments[1], url.searchParams.get("h") || "");
  }
  if (!/(^|\.)vimeo\.com$/i.test(url.hostname)) return null;
  if (/^\d+$/.test(segments[0] || "")) return vimeoEmbed(segments[0], segments[1] || "");
  if (segments[0] === "channels" && /^\d+$/.test(segments[2] || "")) return vimeoEmbed(segments[2]);
  return null;
}
function spotifyEmbedFromUrl(url, attrs = {}) {
  if (url.hostname.toLowerCase() !== "open.spotify.com") return null;
  let segments = pathSegments(url);
  if (segments[0] === "embed") segments = segments.slice(1);
  if (/^intl-[a-z]{2}$/i.test(segments[0] || "")) segments = segments.slice(1);
  const [type, id] = segments;
  if (!["track", "album", "playlist", "show", "episode"].includes(type) || !/^[A-Za-z0-9]{22}$/.test(id || "")) return null;
  const height = heightValue(attrs, ["track", "episode"].includes(type) ? 152 : 352, 80, 600);
  return {
    key: "spotify",
    frame: "embed-frame",
    html: sizedIframe("spotify-embed", `https://open.spotify.com/embed/${type}/${id}`, "Spotifyの埋め込み", height, ' allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"'),
  };
}
function soundcloudTrackUrl(url) {
  if (url.hostname === "api.soundcloud.com") {
    if (!/^\/(?:tracks|playlists)\/\d+\/?$/.test(url.pathname)) return null;
    return "https://api.soundcloud.com" + url.pathname;
  }
  if (!/(^|\.)soundcloud\.com$/i.test(url.hostname)) return null;
  const segments = pathSegments(url);
  if (segments.length < 2 || segments.length > 3) return null;
  if (!segments.every((segment) => /^[\w-]+$/.test(segment))) return null;
  if (["you", "discover", "stream", "upload", "popular", "charts", "tags", "categories", "settings", "pages", "pro", "basic"].includes(segments[0].toLowerCase())) return null;
  if (segments.length === 3 && segments[1].toLowerCase() !== "sets") return null;
  return `https://soundcloud.com/${segments.join("/")}`;
}
function soundcloudEmbed(trackUrl, attrs = {}) {
  if (!trackUrl) return null;
  const height = heightValue(attrs, (pathSegments(new URL(trackUrl)).length === 3 || trackUrl.startsWith("https://api.soundcloud.com/playlists/")) ? 450 : 166, 100, 600);
  return {
    key: "soundcloud",
    frame: "embed-frame",
    html: sizedIframe("soundcloud-embed", `https://w.soundcloud.com/player/?url=${encodeURIComponent(trackUrl)}&visual=true`, "SoundCloudの埋め込み", height, ' allow="autoplay"'),
  };
}
function soundcloudEmbedFromUrl(url, attrs = {}) {
  if (url.hostname.toLowerCase() === "w.soundcloud.com") {
    const target = embedUrl(url.searchParams.get("url") || "");
    return target ? soundcloudEmbed(soundcloudTrackUrl(target), attrs) : null;
  }
  return soundcloudEmbed(soundcloudTrackUrl(url), attrs);
}
function dailymotionEmbed(id) {
  if (!/^[A-Za-z0-9]{4,32}$/.test(id || "")) return null;
  return {
    key: "dailymotion",
    frame: "video-embed-frame embed-frame",
    html: `<iframe class="dailymotion-embed" src="https://www.dailymotion.com/embed/video/${id}" title="Dailymotionの埋め込み" loading="lazy" allow="autoplay; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`,
  };
}
function dailymotionEmbedFromUrl(url) {
  if (!/(^|\.)dailymotion\.com$/i.test(url.hostname) && url.hostname.toLowerCase() !== "dai.ly") return null;
  const segments = pathSegments(url);
  let id = "";
  if (segments[0] === "embed" && segments[1] === "video") id = segments[2] || "";
  else if (url.hostname.toLowerCase() === "dai.ly") id = segments[0] || "";
  else if (segments[0] === "video") id = segments[1] || "";
  const clean = id.split(/[?#]/)[0];
  return dailymotionEmbed(clean);
}
function instagramEmbed(type, code) {
  if (!["p", "reel", "tv"].includes(type || "") || !/^[A-Za-z0-9_-]+$/.test(code || "")) return null;
  const url = `https://www.instagram.com/${type}/${code}/`;
  return {
    key: "instagram",
    loader: "instagram",
    frame: "embed-frame",
    html: `<blockquote class="instagram-media" data-instgrm-permalink="${url}" data-instgrm-version="14"><a href="${url}">${url}</a></blockquote>`,
  };
}
function instagramEmbedFromUrl(url) {
  if (!/(^|\.)instagram\.com$/i.test(url.hostname)) return null;
  const segments = pathSegments(url);
  return instagramEmbed((segments[0] || "").toLowerCase(), segments[1] || "");
}
function tiktokIframeEmbed(id, attrs = {}) {
  if (!/^\d+$/.test(id || "")) return null;
  const height = heightValue(attrs, 720, 400, 900);
  return {
    key: "tiktok",
    frame: "embed-frame",
    html: sizedIframe("tiktok-embed", `https://www.tiktok.com/embed/v2/${id}`, "TikTokの埋め込み", height),
  };
}
function tiktokEmbed(user, id) {
  if (!/^\d+$/.test(id || "")) return null;
  if (!user) return tiktokIframeEmbed(id);
  if (!/^[\w.]{1,24}$/.test(user)) return null;
  const href = `https://www.tiktok.com/@${user}/video/${id}`;
  return {
    key: "tiktok",
    loader: "tiktok",
    frame: "embed-frame",
    html: `<blockquote class="tiktok-embed" cite="${href}" data-video-id="${id}"><a href="${href}">${href}</a></blockquote>`,
  };
}
function tiktokEmbedFromUrl(url, attrs = {}) {
  if (!/(^|\.)tiktok\.com$/i.test(url.hostname)) return null;
  const segments = pathSegments(url).map((segment) => {
    try { return decodeURIComponent(segment); } catch { return segment; }
  });
  if (segments[0] === "embed" && segments[1] === "v2") return tiktokIframeEmbed(segments[2], attrs);
  if (segments[0]?.startsWith("@") && segments[1] === "video") return tiktokEmbed(segments[0].slice(1), segments[2]);
  return null;
}
function codepenEmbed(user, slug, attrs = {}) {
  if (!/^[\w-]{1,30}$/.test(user || "") || !/^[A-Za-z0-9]{4,32}$/.test(slug || "")) return null;
  const height = heightValue(attrs, 300, 200, 800);
  const tabs = [...new Set((attrs["data-default-tab"] || "").split(",").map((tab) => tab.trim().toLowerCase()).filter((tab) => ["html", "css", "js", "result"].includes(tab)))];
  const tabAttr = tabs.length ? ` data-default-tab="${tabs.join(",")}"` : "";
  return {
    key: "codepen",
    loader: "codepen",
    frame: "embed-frame",
    html: `<p class="codepen" data-height="${height}"${tabAttr} data-slug-hash="${slug}" data-user="${user}"><span><a href="https://codepen.io/${user}/pen/${slug}">See the Pen on CodePen</a></span></p>`,
  };
}
function codepenEmbedFromUrl(url) {
  if (!/(^|\.)codepen\.io$/i.test(url.hostname)) return null;
  const segments = pathSegments(url);
  if (!["pen", "full", "details"].includes(segments[1] || "")) return null;
  return codepenEmbed(segments[0], segments[2]);
}
function xEmbed(screen, id, attrs = "", inner = "") {
  const html = twitterEmbed(attrs || 'class="twitter-tweet"', inner || `<a href="https://x.com/${screen}/status/${id}">https://x.com/${screen}/status/${id}</a>`);
  return html ? { key: "x", loader: "x", frame: "twitter-embed-frame", html } : null;
}
function xEmbedFromUrl(url) {
  if (!/(^|\.)(?:twitter\.com|x\.com)$/i.test(url.hostname)) return null;
  const segments = pathSegments(url);
  if (segments[1] !== "status" && segments[1] !== "statuses") return null;
  return xEmbed(segments[0], segments[2]);
}
function iframeProviderEmbed(attributes) {
  const attrs = parseAttributes(attributes);
  const note = noteEmbed(attributes);
  if (note) return {
    key: "note",
    frame: "note-embed-frame",
    html: `<iframe class="note-embed" src="https://note.com/embed/notes/${note.id}" height="${note.height}" style="height:${note.height}px" loading="lazy" title="noteの埋め込み" referrerpolicy="strict-origin-when-cross-origin"></iframe>`,
  };
  const url = embedUrl((attrs.src || "").trim().replace(/&amp;/gi, "&"));
  if (!url || url.protocol !== "https:") return null;
  const youtube = youtubeIdFromUrl(url);
  if (youtube) return youtubeEmbed(youtube, url);
  const vimeo = vimeoFromUrl(url);
  if (vimeo) return vimeo;
  const spotify = spotifyEmbedFromUrl(url, attrs);
  if (spotify) return spotify;
  if (url.hostname.toLowerCase() === "w.soundcloud.com") return soundcloudEmbedFromUrl(url, attrs);
  const dailymotion = dailymotionEmbedFromUrl(url);
  if (dailymotion) return dailymotion;
  const tiktok = tiktokEmbedFromUrl(url, attrs);
  if (tiktok) return tiktok;
  return null;
}
function blockquoteProviderEmbed(attributes, inner) {
  const attrs = parseAttributes(attributes);
  const classes = (attrs.class || "").split(/\s+/);
  if (classes.includes("twitter-tweet")) return xEmbed("", "", attributes, inner);
  if (classes.includes("instagram-media")) {
    const permalink = embedUrl(attrs["data-instgrm-permalink"] || "");
    if (permalink) {
      const fromPermalink = instagramEmbedFromUrl(permalink);
      if (fromPermalink) return fromPermalink;
    }
    for (const match of inner.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)) {
      const target = embedUrl(match[1]);
      const embed = target ? instagramEmbedFromUrl(target) : null;
      if (embed) return embed;
    }
    return null;
  }
  if (classes.includes("tiktok-embed")) {
    const cite = embedUrl(attrs.cite || "");
    if (cite) {
      const fromCite = tiktokEmbedFromUrl(cite);
      if (fromCite) return fromCite;
    }
    if (/^\d+$/.test(attrs["data-video-id"] || "")) return tiktokIframeEmbed(attrs["data-video-id"]);
    for (const match of inner.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)) {
      const target = embedUrl(match[1]);
      const embed = target ? tiktokEmbedFromUrl(target) : null;
      if (embed) return embed;
    }
    return null;
  }
  return null;
}
function codepenParagraphEmbed(attributes) {
  const attrs = parseAttributes(attributes);
  if (!(attrs.class || "").split(/\s+/).includes("codepen")) return null;
  return codepenEmbed(attrs["data-user"], attrs["data-slug-hash"], attrs);
}
function bareUrlEmbed(raw) {
  const cleaned = String(raw || "").trim().replace(/[。.、]+$/, "").replace(/[.,;:!?]+$/, "");
  const url = embedUrl(cleaned);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  const youtube = youtubeIdFromUrl(url);
  if (youtube) return youtubeEmbed(youtube, url);
  const x = xEmbedFromUrl(url);
  if (x) return x;
  const instagram = instagramEmbedFromUrl(url);
  if (instagram) return instagram;
  const tiktok = tiktokEmbedFromUrl(url);
  if (tiktok) return tiktok;
  const spotify = spotifyEmbedFromUrl(url);
  if (spotify) return spotify;
  const soundcloud = soundcloudEmbed(soundcloudTrackUrl(url));
  if (soundcloud) return soundcloud;
  const codepen = codepenEmbedFromUrl(url);
  if (codepen) return codepen;
  const vimeo = vimeoFromUrl(url);
  if (vimeo) return vimeo;
  if (host === "dai.ly" || /(^|\.)dailymotion\.com$/i.test(host)) return dailymotionEmbedFromUrl(url);
  return null;
}
export function markdownBody(body, mediaKey = null, loadersEmitted = new Set()) {
  const embeds = [];
  const store = (embed, block) => {
    if (!embed) return null;
    const token = `${embed.key || "embed"}${crypto.randomUUID().replaceAll("-", "")}${embeds.length}end`;
    let html = embed.html;
    if (embed.loader && embedLoaders[embed.loader] && !loadersEmitted.has(embed.loader)) {
      loadersEmitted.add(embed.loader);
      html += embedLoaders[embed.loader];
    }
    embeds.push({ token, block, frame: embed.frame || "embed-frame", html });
    return token;
  };
  // Keep code examples out of the provider-specific preprocessing.
  const source = String(body ?? "").replace(/\r\n?/g, "\n");
  const lines = source.split("\n");
  const protectedCode = new Map();
  const prefix = crypto.randomUUID().replaceAll("-", "");
  const tokens = [];
  markdown.block.parse(source, markdown, {}, tokens);
  for (const token of tokens) {
    if (token.type !== "fence" && token.type !== "code_block") continue;
    const [start, end] = token.map;
    for (let i = start; i < end; i++) {
      const key = prefix + i;
      protectedCode.set(key, lines[i]);
      lines[i] = key;
    }
  }
  let prepared = lines.join("\n").replace(/(?<!\x60)(\x60+)(?!\x60)([^\n]*?)(?<!\x60)\1(?!\x60)/g, span => {
    const key = prefix + "c" + protectedCode.size + "end";
    protectedCode.set(key, span);
    return key;
  }).replace(noteScriptPattern, "");
  for (const pattern of embedLoaderScriptPatterns) prepared = prepared.replace(pattern, "");
  prepared = prepared
    .replace(noteIframeLinePattern, (whole, attributes) => {
      const token = store(iframeProviderEmbed(attributes), true);
      return token ? `\n\n${token}\n\n` : whole;
    })
    .replace(noteIframePattern, (whole, attributes) => store(iframeProviderEmbed(attributes), false) ?? whole)
    .replace(twitterBlockquotePattern, (whole, attributes, inner) => {
      const token = store(blockquoteProviderEmbed(attributes, inner), true);
      return token ? `\n\n${token}\n\n` : whole;
    })
    .replace(codepenParagraphPattern, (whole, attributes) => {
      const token = store(codepenParagraphEmbed(attributes), true);
      return token ? `\n\n${token}\n\n` : whole;
    })
    .replace(/^[ \t]*(https?:\/\/[^\s<>"']+)[ \t]*$/gm, (whole, url) => {
      const token = store(bareUrlEmbed(url), true);
      return token ? `\n\n${token}\n\n` : whole;
    });
  if (protectedCode.size)
    prepared = prepared.replace(new RegExp(prefix + "(?:c[0-9]+end|[0-9]+)", "g"), key => protectedCode.get(key));
  const env = { bodyTags: [] };
  let html = markdown.render(prepared, env);
  html += env.bodyTags.reverse().map(tag => "</" + tag + ">").join("");
  for (const embed of embeds) {
    if (embed.block)
      html = html.split(`<p>${embed.token}</p>`).join(`<div class="${embed.frame}">${embed.html}</div>`);
    html = html.split(embed.token).join(embed.html);
  }
  return mediaKey
    ? html.replace(/\/media\/([a-f0-9]{32}\.(?:jpg|png|webp))/g, "/media/$1?key=" + mediaKey)
    : html;
}
// Accept spaces inside bold markers without rewriting code or stored Markdown.
markdown.inline.ruler.before("emphasis", "spaced_strong", (state, silent) => {
  if (!state.src.startsWith("**", state.pos) || state.level >= state.md.options.maxNesting) return false;
  const match = /^\*\*(?!\*)([^\n]*?)(?<!\\)\*\*(?!\*)/.exec(state.src.slice(state.pos, state.posMax));
  if (!match || !/^[ \t\u3000]|[ \t\u3000]$/.test(match[1])) return false;
  const content = match[1].trim();
  if (!content) return false;
  if (!silent) {
    state.push("strong_open", "strong", 1).markup = "**";
    const children = [];
    state.md.inline.parse(content, state.md, state.env, children);
    state.tokens.push(...children);
    state.push("strong_close", "strong", -1).markup = "**";
  }
  state.pos += match[0].length;
  return true;
});

export function escape(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
const date = (ms) =>
  new Date(ms).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" });
export const entryPath = (p) =>
  p.kind === "diary" ? `/diary/${p.entry_date}/` : `/blog/${p.slug}/`;
export function shareMetadata(post, origin, mediaKey = null) {
  const withKey = (url) =>
    mediaKey ? url + (url.includes("?") ? "&" : "?") + "key=" + mediaKey : url;
  let image = /^[a-f0-9]{32}\.(?:jpg|png|webp)$/.test(post.photo || "")
    ? withKey(origin + "/media/" + post.photo) : null;
  let text = "";
  function visit(tokens) {
    for (const token of tokens) {
      if (token.type === "image" && post.kind !== "diary") {
        if (!image) {
          try {
            const url = new URL(token.attrGet("src"), origin + "/");
            if (url.origin === origin && /^\/(?:images|media|research\/files)\//.test(url.pathname))
              image = withKey(url.href);
          } catch { /* A malformed image cannot become a share image. */ }
        }
      } else if (token.children) visit(token.children);
      else if (["text", "code_inline"].includes(token.type)) text += token.content;
      else if (["softbreak", "hardbreak"].includes(token.type)) text += " ";
      if (token.block && token.nesting === -1) text += " ";
    }
  }
  let shareSource = String(post.body || "").replace(noteIframePattern, "").replace(noteScriptPattern, "");
  for (const pattern of embedLoaderScriptPatterns) shareSource = shareSource.replace(pattern, "");
  shareSource = shareSource
    .replace(twitterBlockquotePattern, "")
    .replace(codepenParagraphPattern, (whole, attributes) => codepenParagraphEmbed(attributes) ? "" : whole)
    .replace(/^[ \t]*(https?:\/\/[^\s<>"']+)[ \t]*$/gm, (whole, url) => bareUrlEmbed(url) ? "" : whole);
  visit(markdown.parse(shareSource, {}));
  return {
    type: "article",
    description: [...text.replace(/\s+/g, " ").trim()].slice(0, 160).join("") || (post.kind === "diary" ? "山近晴也の日記。日々のこと、音楽、写真。" : post.title || "山近晴也のBlog"),
    image: image || origin + (post.kind === "diary" ? "/images/diary-og-card.png" : "/images/og-card.png"),
  };
}
const switcher = (active) =>
  `<nav class="journal-tabs" aria-label="読みもの"><a href="/blog/"${active === "blog" ? ' aria-current="page"' : ""}>Blog</a><a href="/diary/"${active === "diary" ? ' aria-current="page"' : ""}>日記</a></nav>`;
export async function page(
  env,
  request,
  main,
  {
    script,
    title = "Blog",
    description = "研究や制作の過程で考えたこと、試したことなど。",
    slug,
    canonical,
    type = "website",
    image = env.SITE_ORIGIN + "/images/og-card.png",
    preview = false,
    noindex = false,
  } = {},
) {
  const asset = await env.ASSETS.fetch(
    new Request(new URL("/blog/", env.SITE_ORIGIN)),
  );
  if (!asset.ok) throw Error("missing template");
  const address =
    env.SITE_ORIGIN +
    (canonical || (slug ? `/blog/${slug}/` : new URL(request.url).pathname));
  let html = (await asset.text())
    .replace(/ style="[^"]*"/g, "")
    .replace(/<main\b[^>]*>[\s\S]*?<\/main>/, () => main)
    .replace(
      /<title>[\s\S]*?<\/title>/,
      () => `<title>${escape(title)} | 山近晴也</title>`,
    )
    .replace(
      /(<meta name="description" content=")[^"]*/,
      (_, prefix) => prefix + escape(description),
    )
    .replace(
      /(<link rel="canonical" href=")[^"]*/,
      (_, prefix) => prefix + escape(address),
    )
    .replace(
      "</head>",
      '<link rel="stylesheet" href="/blog-ui/katex/katex.min.css?v=20261126a"><link rel="stylesheet" href="/blog-ui/blog.css?v=20261209a"></head>',
    )
    .replace(/<p class="diary-link"[\s\S]*?<\/p>/, "")
    .replace(
      /<footer>[\s\S]*?<\/footer>/,
      '<footer class="journal-footer"><span>© 山近晴也</span><nav><a href="/contact/">Contact</a><a href="/blog/privacy/">データの扱い</a></nav></footer>',
    );
  if (preview) {
    const version = crypto.randomUUID();
    html = html.replace(/(<link\b[^>]*rel="stylesheet"[^>]*href=")([^"]+)(")/g,
      (_, prefix, href, suffix) => prefix + href.split("?")[0] + "?preview=" + version + suffix);
  }
  if (script)
    html = html.replace(
      "</body>",
      `<script type="module" src="/blog-ui/${script}.js?v=20261215a"></script></body>`,
    );
  const cards = {
    "og:type": type,
    "og:title": title + " | 山近晴也",
    "og:description": description,
    "og:url": address,
    "og:image": image,
    "og:image:alt": title,
    "twitter:card": "summary_large_image",
    "twitter:site": "@YamachikaSeiya",
    "twitter:title": title + " | 山近晴也",
    "twitter:description": description,
    "twitter:image": image,
    "twitter:image:alt": title,
  };
  html = html.replace(/<meta\b[^>]*>/gi, tag => {
    const key = tag.match(/\b(?:name|property)="([^"]+)"/i)?.[1];
    return Object.hasOwn(cards, key) ? "" : tag;
  }).replace("</head>", () => (noindex ? '<meta name="robots" content="noindex">' : "") + (String(main).includes("twitter-tweet") ? '<meta name="twitter:widgets:csp" content="on">' : "") + Object.entries(cards).map(([key, value]) =>
    `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${escape(value)}">`
  ).join("") + "</head>");
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
export function listing(posts) {
  return `<main class="blog-shell journal-index">${switcher("blog")}<header class="index-heading"><p class="eyebrow">山近晴也の記録</p><h1>Blog<span class="heading-dot">.</span></h1></header><div class="post-list">${posts.length ? posts.map((p) => `<article class="post-row${p.photo ? " has-thumbnail" : ""}"><div><p class="post-meta">${date(p.published_at)}</p><h2><a href="/blog/${escape(p.slug)}/">${escape(p.title)}<span aria-hidden="true">↗</span></a></h2></div>${p.photo ? `<a tabindex="-1" aria-hidden="true" href="/blog/${escape(p.slug)}/"><img src="/media/${escape(p.photo)}" alt="" loading="lazy"></a>` : ""}</article>`).join("") : '<p class="empty-state">まだ記事はありません。</p>'}</div></main>`;
}
function interactions(p) {
  return `<section class="article-end" aria-label="記事への反応"><div class="reaction-bar"><button id="like" class="like-button" type="button" aria-pressed="false" aria-label="いいね" disabled><span id="like-icon" aria-hidden="true">♡</span><span id="likes">0</span></button><a class="share-link" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(p.kind === "diary" ? p.entry_date + "の日記" : p.title)}&url=${encodeURIComponent("https://yamachikaseiya.com" + entryPath(p))}" target="_blank" rel="noopener noreferrer">Xで共有 ↗</a></div><p id="notice" role="status" aria-live="polite"></p><div class="comments-heading" hidden><h2>コメント</h2><span id="comment-count"></span></div><div id="comments"></div><details id="comment-composer" class="comment-composer"><summary>コメントを書く</summary><form id="comment-form"><p id="reply-label" class="reply-label" hidden></p><input type="hidden" name="parentId"><p id="owner-identity" class="identity" hidden>山近晴也 <span class="author-badge">本人</span></p><label id="name-label"><span class="visually-hidden">名前（任意）</span><input name="name" maxlength="40" autocomplete="nickname" placeholder="名前（任意）"></label><label><span class="visually-hidden">コメント</span><textarea name="body" maxlength="2000" rows="3" required placeholder="コメントをどうぞ"></textarea></label><details id="email-label" hidden><summary>返信をメールで受け取る</summary><label><span class="visually-hidden">メールアドレス</span><input name="email" type="email" maxlength="254" autocomplete="email" placeholder="メールアドレス（非公開）"></label><small>確認メールから有効にできます。</small></details><div id="challenge"></div><button id="retry-challenge" type="button" class="text-button" hidden>再試行</button><div class="form-bottom"><small id="moderation-note">承認後に公開します。</small><div><button type="button" id="cancel-reply" class="text-button" hidden>キャンセル</button><button type="submit" class="primary-button" disabled>送信</button></div></div><p id="form-notice" role="status" aria-live="polite"></p></form></details></section>`;
}
export function article(p, preview = false, mediaKey = null, share = false) {
  const photo = p.photo
    ? `<figure><img src="/media/${escape(p.photo)}${mediaKey ? "?key=" + escape(mediaKey) : ""}" alt="記事の写真"></figure>`
    : "";
  const nav = share
    ? switcher("blog")
    : `<a class="article-back" href="${preview ? "/admin/" : "/blog/"}">← ${preview ? "管理画面" : "Blog"}</a>`;
  return `<main class="article-shell"${share ? "" : ` data-slug="${escape(p.slug)}"`}>${nav}${preview ? '<p class="preview-caption">下書きプレビュー</p>' : ""}<article><header class="article-header"><p class="post-meta">${p.published_at ? date(p.published_at) : "下書き"}</p><h1>${escape(p.title)}</h1><p class="byline"><img src="/images/profile-photo.jpg" alt="">山近晴也<span class="author-badge">本人</span></p></header><div class="article-body">${photo}${p.body ? markdownBody(p.body, mediaKey) : ""}</div></article>${preview || share ? "" : interactions(p) + '<p class="article-diary-link"><a href="/diary/">日記</a></p>'}</main>`;
}
export function musicThumb(music) {
  let u;
  try {
    u = new URL(music);
  } catch {
    return null;
  }
  const id =
    (u.hostname === "youtu.be" && u.pathname.slice(1)) ||
    (/(^|\.)youtube\.com$/.test(u.hostname) &&
      (u.pathname === "/watch" ? u.searchParams.get("v") : u.pathname.match(/^\/shorts\/([^/]+)/)?.[1]));
  return id && /^[\w-]{11}$/.test(id) ? `https://i.ytimg.com/vi/${id}/hq720.jpg` : null;
}
function diaryLeaf(p, latest = false, mediaKey = null, loadersEmitted) {
  const thumb = p.photo ? null : musicThumb(p.music);
  const media = (src) => mediaKey ? src + "?key=" + mediaKey : src;
  const words = p.body ? markdownBody(p.body, mediaKey, loadersEmitted) : "";
  return `<article class="diary-leaf${p.photo || thumb ? " has-photo" : ""}${thumb ? " has-music-thumb" : ""}">${p.photo ? `<img class="diary-background" src="${media("/media/" + escape(p.photo))}" alt="">` : thumb ? `<img class="diary-background diary-music-thumb" src="${thumb}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}<div class="diary-copy"><div class="diary-date"><div class="diary-date-label"><time datetime="${escape(p.entry_date)}">${escape(p.entry_date.replaceAll("-", "."))}</time>${latest ? '<span class="diary-latest">Latest</span>' : ""}</div>${p.music ? `<a class="music-link" href="${escape(p.music)}" target="_blank" rel="noopener noreferrer"><span class="music-note" aria-hidden="true">♫</span> <span class="music-title">${escape(p.song || "今日の音楽")}</span><span aria-hidden="true">↗</span></a>` : ""}</div>${p.body ? `<div class="diary-words">${words}</div>` : ""}</div></article>`;
}
export function diary(p, entries = [], preview = false, share = false, mediaKey = null) {
  const ordered = [...entries].sort((a,b) => b.entry_date.localeCompare(a.entry_date));
  const others = ordered.filter(e => e.id !== p?.id);
  const index = ordered.findIndex(e => e.id === p?.id);
  const newer = index > 0 ? ordered[index-1] : null;
  const older = index >= 0 ? ordered[index+1] : null;
  const loadersEmitted = new Set();
  const leaf = entry => entry ? diaryLeaf(entry, entry.id === ordered[0]?.id, share ? mediaKey : null, loadersEmitted) : "";
  const arrow = (entry, step, label, symbol) => entry
    ? `<a data-diary-step="${step}" href="${entryPath(entry)}#diary-reader" aria-label="${label}">${symbol}</a>`
    : `<span class="diary-nav-disabled" aria-hidden="true">${symbol}</span>`;
  const reader = share || preview ? diaryLeaf(p, false, mediaKey) : `<nav class="diary-navigation" aria-label="日記の移動">${arrow(newer,-1,"新しい日記","←")}${arrow(older,1,"古い日記","→")}</nav><div class="diary-slider" id="diary-reader" tabindex="0" aria-label="日記。左右キーで移動"><div class="diary-track"><div class="diary-slide" aria-hidden="true" inert>${leaf(newer)}</div><div class="diary-slide is-current">${leaf(p)}</div><div class="diary-slide" aria-hidden="true" inert>${leaf(older)}</div></div></div>`;
  return `<main class="article-shell diary-shell"${p && !share ? ` data-slug="${escape(p.slug)}"` : ""}>${switcher("diary")}<header class="diary-heading"><h1>日記</h1>${!share && others.length ? `<details class="diary-archive"><summary>ほかの日記</summary><nav class="date-strip" aria-label="日記の日付">${others.map(e => `<a href="${entryPath(e)}">${escape(e.entry_date.replaceAll("-", "."))}</a>`).join("")}</nav></details>` : ""}</header>${preview ? '<p class="preview-caption">下書きプレビュー</p>' : ""}${p ? reader + (preview || share ? "" : interactions(p)) : '<div class="diary-empty"><p>まだ日記はありません。</p></div>'}</main>`;
}
export function adminPage() {
  return `<main class="admin-shell blog-shell"><header class="admin-heading"><h1>書く<span class="heading-dot">.</span></h1><a class="logout-link" href="/cdn-cgi/access/logout">ログアウト ↗</a></header><nav class="editor-tabs" aria-label="管理メニュー"><button type="button" data-tab="blog" aria-pressed="true">記事</button><button type="button" data-tab="diary" aria-pressed="false">日記</button><button type="button" data-tab="comments" aria-pressed="false">コメント<span id="pending-count"></span></button></nav><p id="notice" role="status" aria-live="polite"></p><div id="writing-panel" class="writing-layout"><aside class="writing-sidebar"><button type="button" id="new-post" class="new-entry">＋ 新しく書く</button><div id="posts"></div></aside><section class="writing-editor"><form id="post-form"><input type="hidden" name="kind" value="blog"><header class="editor-heading"><h2 id="editor-title">新しい記事</h2><span id="editor-state"></span></header><div id="blog-fields"><label><span class="visually-hidden">タイトル</span><input class="title-input" name="title" maxlength="160" required placeholder="タイトル"></label><details class="url-setting"><summary>URL</summary><label><span class="visually-hidden">URLの末尾</span><input name="slug" maxlength="80" pattern="[a-z0-9]+(-[a-z0-9]+)*" required placeholder="first-post"></label></details></div><div id="diary-fields" hidden><label class="date-label">日付<input type="date" name="date"></label></div><div id="share-fields" hidden><span class="share-label">限定共有</span><button type="button" id="share-create" class="share-button">共有リンクを作成</button><span id="share-active" hidden><a id="share-url" target="_blank" rel="noopener noreferrer"></a><button type="button" id="share-copy" class="text-button">コピー</button><button type="button" id="share-revoke" class="text-button">無効にする</button></span></div><label><span class="visually-hidden">本文</span><textarea class="body-input" name="body" rows="14" maxlength="20000" required placeholder="Markdown・HTMLで書く（<mark>強調</mark>、## 小見出し、**太字**、\\alpha で数式、noteのiframe、対応サービスの埋め込みコードやURL）"></textarea></label><div class="body-photo-editor"><div><label class="photo-picker" for="body-photo">＋ 本文に写真を追加</label><input class="visually-hidden" id="body-photo" type="file" accept="image/jpeg,image/png,image/webp" multiple><span id="body-photo-state" class="help-text">選んだ写真を本文のカーソル位置に差し込みます。JPEG・PNG・WebP、5MBまで。</span></div></div><div class="photo-editor"><img id="photo-preview" alt="登録する写真" hidden><div><label class="photo-picker" for="photo">＋ 写真を追加</label><input class="visually-hidden" id="photo" type="file" accept="image/jpeg,image/png,image/webp"><button type="button" id="remove-photo" class="text-button" hidden>写真を外す</button></div><p id="photo-state" class="help-text"></p></div><details id="music-fields" hidden><summary>♫ 音楽を添える</summary><label><span class="visually-hidden">音楽のURL</span><input name="music" type="url" placeholder="https://…"></label><label><span class="visually-hidden">曲名</span><input name="song" maxlength="120" placeholder="曲名（任意）"></label></details><div class="editor-actions"><button type="button" id="preview" class="text-button" disabled>プレビュー ↗</button><div><button type="submit" name="action" value="save">保存</button><button type="submit" name="action" value="published" class="primary-button">公開</button></div></div><p id="save-notice" role="status" aria-live="polite"></p></form></section></div><section id="comments-panel" class="moderation-panel" hidden><div class="moderation-heading"><h2>コメント</h2><label><span class="visually-hidden">表示するコメント</span><select id="comment-filter"><option value="pending">承認待ち</option><option value="all">すべて</option></select></label></div><div id="moderation"></div></section></main>`;
}
export function notificationPage() {
  return `<main class="article-shell notification-shell"><p class="eyebrow">返信通知</p><h1>お知らせの設定</h1><p id="notification-description">メールのリンクから開いてください。</p><p id="notice" role="status" aria-live="polite"></p><button type="button" class="primary-button" id="confirm-notification" hidden>通知を有効にする</button><button type="button" id="unsubscribe-notification" hidden>通知を解除する</button><p><a href="/blog/">← Blog</a></p></main>`;
}
