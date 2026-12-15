// Rebuild author markup from allowed tags and attributes. Markdown's raw HTML
// option stays off, so unsupported markup remains visible as text.
const blocks = new Set("div p details summary figure figcaption table thead tbody tfoot tr th td caption ul ol li h1 h2 h3 h4 h5 h6 hr pre".split(" "));
const tags = new Set([...blocks, ..."span mark ruby rt rp sub sup small big strong b i em u s del ins abbr time kbd samp var code q cite a img br wbr bdi bdo".split(" ")]);
const voids = new Set(["br", "hr", "img", "wbr"]);
const properties = new Set(("color background-color font-size font-weight font-style font-family text-align text-decoration text-decoration-color text-decoration-line text-decoration-style line-height letter-spacing white-space vertical-align border border-radius border-color border-width border-style padding margin width max-width height").split(" "));

function decoration(value) {
  return value.split(";").map(part => {
    const [name, val] = part.split(":").map(s => s.trim());
    if (!properties.has(name) || !val || !/^[\w\s#.,%()\-]+$/.test(val)) return "";
    if (/\(/.test(val) && !/^(?:rgba?|hsla?)\([\d.,%\s]+\)$/i.test(val)) return "";
    return name + ":" + val;
  }).filter(Boolean).join(";");
}

function attribute(tag, name, value) {
  if (name === "style") return decoration(value);
  if (["title", "lang", "dir"].includes(name)) return value;
  if (tag === "details" && name === "open") return "open";
  if (tag === "a" && name === "href" && /^(?:https?:\/\/|mailto:|#|\/(?![\/\\])|\.\.?\/)/i.test(value)) return value;
  if (tag === "img" && name === "src" && /^\/(?![\/\\])/.test(value)) return value;
  if (tag === "img" && name === "alt") return value;
  if (["width","height","colspan","rowspan","start"].includes(name) && /^\d{1,4}$/.test(value)) return value;
  return "";
}

export function installBodyHtml(md) {
  const { escapeHtml, unescapeAll } = md.utils;
  md.inline.ruler.before("html_inline", "body_tag", (state, silent) => {
    if (state.src[state.pos] !== "<") return false;
    const input = state.src.slice(state.pos, state.posMax);
    const match = /^<(\/?)([a-z][a-z0-9]*)(?=[\s/>])/i.exec(input);
    if (!match) return false;
    const tag = match[2].toLowerCase();
    if (!tags.has(tag)) return false;
    let pos = match[0].length;
    let html = "<" + match[1] + tag;
    const attrs = /\s+([\w:-]+)(?:\s*=\s*(?:"([^"<>]*)"|'([^'<>]*)'|([^\s"'=<>`]+)))?/y;
    while (!match[1]) {
      attrs.lastIndex = pos;
      const attr = attrs.exec(input);
      if (!attr) break;
      pos = attrs.lastIndex;
      const name = attr[1].toLowerCase();
      const value = attribute(tag, name, unescapeAll(attr[2] ?? attr[3] ?? attr[4] ?? ""));
      if (value) html += " " + name + '="' + escapeHtml(value) + '"';
    }
    const end = /^\s*\/?>/.exec(input.slice(pos));
    if (!end || (match[1] && voids.has(tag))) return false;
    if (!silent) state.push("body_tag", tag, 0).content = html + ">";
    state.pos += pos + end[0].length;
    return true;
  });
  md.renderer.rules.body_tag = (tokens, i, options, env) => {
    const { tag, content } = tokens[i];
    const stack = env.bodyTags ??= [];
    if (content.startsWith("</")) {
      if (stack.at(-1) !== tag) return escapeHtml(content);
      stack.pop();
    } else if (!voids.has(tag)) stack.push(tag);
    return content;
  };
  // Parse structural lines without wrapping them in Markdown paragraphs.
  md.block.ruler.before("paragraph", "body_line", (state, line, end, silent) => {
    if (state.sCount[line] - state.blkIndent >= 4) return false;
    const content = state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]);
    const tag = /^<\/?([a-z][a-z0-9]*)(?=[\s/>])/i.exec(content)?.[1]?.toLowerCase();
    if (!blocks.has(tag)) return false;
    if (silent) return true;
    const token = state.push("inline", "", 0);
    token.content = content;
    token.map = [line, line + 1];
    token.children = [];
    state.line = line + 1;
    return true;
  }, { alt: ["paragraph"] });
}
