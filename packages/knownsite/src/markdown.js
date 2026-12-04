// A Markdown copy of each page, for AI agents: the page's own content (headings, paragraphs, lists,
// links, tables, code) without menus, scripts or styling. Agents read it with far fewer tokens than
// HTML. Zero dependencies: a small tag walker, not a full HTML parser, tuned for built pages.
import { decodeEntities } from './scan.js';

const BLOCK = new Set(['p', 'div', 'section', 'article', 'aside', 'figure', 'figcaption', 'details', 'summary',
  'dl', 'dt', 'dd', 'address', 'form', 'fieldset', 'main', 'center']);
const SPACED = new Set(['span', 'label', 'time', 'small', 'abbr', 'data', 'output', 'mark']);
const SKIP = ['script', 'style', 'noscript', 'template', 'svg', 'nav', 'header', 'footer', 'button', 'select', 'iframe', 'canvas', 'dialog'];

/** URL path → Markdown file path: "/" → "index.md", "/blog/a" → "blog/a.md". */
export const markdownFile = (urlPath) => (urlPath === '/' ? 'index.md' : `${urlPath.slice(1)}.md`);

/**
 * The page's main content as Markdown: <main> if present, else <body>, without nav, header, footer
 * and controls. Links and images are made absolute against `pageUrl`.
 */
export function htmlToMarkdown(html, pageUrl, title = '') {
  // Comments go without a trace: React puts <!-- --> between adjacent text ("Canva" + "?").
  let s = html.replace(/<!--[\s\S]*?-->/g, '');
  // Decorative elements screen readers skip (icons, duplicated visuals). Not the `hidden` class or
  // attribute: responsive layouts hide content per screen size that is still the page's content.
  s = s.replace(/<(\w+)\b[^>]*\saria-hidden=["']true["'][^>]*>[\s\S]*?<\/\1>/gi, ' ');
  for (const t of SKIP) s = s.replace(new RegExp(`<${t}\\b[\\s\\S]*?</${t}>`, 'gi'), ' ');
  const main = s.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const body = s.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  s = main ? main[1] : body ? body[1] : s;

  const abs = (u) => { try { return new URL(decodeEntities(u), pageUrl).href; } catch { return null; } };
  const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(1).find((v) => v !== undefined);

  let out = '';
  const lists = [];      // { ordered, n }
  const marks = [];      // open link / blockquote / cell starts: { kind, at, href }
  let pre = 0;
  let gap = false;       // just closed a span-like element: words laid out apart by CSS need a space
  let table = null;      // { rows: [[cell]], row: [] }
  let linkEnd = -1;      // out.length just after the last link closed
  const atLineStart = () => out === '' || /[\n]$|(^|\n)(#{1,6} |\s*(- |\d+\. )|> )$/.test(out);
  const block = (n = 2) => { out = out.replace(/[ \t]+$/, ''); if (out && !out.endsWith('\n'.repeat(n))) out += '\n'.repeat(n - (out.endsWith('\n') ? 1 : 0)); };

  for (const m of s.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?>|[^<]+|</g)) {
    if (!m[2]) {
      // Text.
      let t = decodeEntities(m[0]);
      if (pre) { out += t; continue; }
      t = t.replace(/\s+/g, ' ');
      if (gap && t.trim() && !/^[\s.,;:!?)\]]/.test(t) && !/\s$/.test(out) && !atLineStart()) t = ` ${t}`;
      gap = false;
      if (atLineStart()) t = t.replace(/^ /, '');
      if (t) out += t.replace(/([\\`*_[\]])/g, '\\$1');
      continue;
    }
    const close = m[1] === '/';
    const tag = m[2].toLowerCase();
    const raw = m[0];
    // A span-like element right after a link: a button and its caption, laid out apart by CSS.
    if (SPACED.has(tag) && (close || out.length === linkEnd)) gap = true;
    if (/^h[1-6]$/.test(tag)) {
      block();
      if (!close) out += `${'#'.repeat(Number(tag[1]))} `;
    } else if (BLOCK.has(tag)) {
      block();
    } else if (tag === 'br') {
      out = out.replace(/[ \t]+$/, '') + (pre ? '\n' : '  \n');
    } else if (tag === 'hr') {
      block(); out += '---'; block();
    } else if (tag === 'ul' || tag === 'ol') {
      if (close) { lists.pop(); if (!lists.length) block(); } else { block(lists.length ? 1 : 2); lists.push({ ordered: tag === 'ol', n: 0 }); }
    } else if (tag === 'li') {
      if (!close) {
        const l = lists.at(-1) ?? { ordered: false, n: 0 };
        block(1);
        out += `${'  '.repeat(Math.max(0, lists.length - 1))}${l.ordered ? `${++l.n}.` : '-'} `;
      }
    } else if (tag === 'pre') {
      if (close) { pre--; out = out.replace(/\n*$/, '\n'); out += '```'; block(); } else { block(); out += '```\n'; pre++; }
    } else if (tag === 'code') {
      if (!pre) out += '`';
    } else if (tag === 'strong' || tag === 'b') {
      out += '**';
    } else if (tag === 'em' || tag === 'i') {
      out += '_';
    } else if (tag === 'a') {
      if (!close) {
        const href = attr(raw, 'href');
        marks.push({ kind: 'a', at: out.length, href: href && !/^(#|javascript:)/i.test(href) ? abs(href) : null });
      } else {
        const mk = marks.findLast((x) => x.kind === 'a');
        if (mk) {
          marks.splice(marks.lastIndexOf(mk), 1);
          const text = out.slice(mk.at).trim();
          // Links laid out side by side as buttons have no space between them in the HTML.
          const before = out.slice(0, mk.at);
          out = before + (/[)\]]$/.test(before) && text ? ' ' : '') + (mk.href && text ? `[${text}](${mk.href})` : text);
          linkEnd = out.length;
        }
      }
    } else if (tag === 'img') {
      const alt = attr(raw, 'alt');
      const src = attr(raw, 'src');
      if (alt?.trim() && src && !src.startsWith('data:')) out += `![${decodeEntities(alt).trim()}](${abs(src)})`;
    } else if (tag === 'blockquote') {
      if (!close) { block(); marks.push({ kind: 'q', at: out.length }); } else {
        const mk = marks.findLast((x) => x.kind === 'q');
        if (mk) {
          marks.splice(marks.lastIndexOf(mk), 1);
          const text = out.slice(mk.at).trim();
          out = out.slice(0, mk.at) + text.split('\n').map((l) => `> ${l}`.trimEnd()).join('\n');
          block();
        }
      }
    } else if (tag === 'table') {
      if (!close) { block(); table = { rows: [], row: null }; } else if (table) {
        const rows = table.rows.filter((r) => r.length);
        const width = Math.max(0, ...rows.map((r) => r.length));
        if (rows.length) {
          const line = (r) => `| ${Array.from({ length: width }, (_, i) => r[i] ?? '').join(' | ')} |`;
          out += [line(rows[0]), `|${' --- |'.repeat(width)}`, ...rows.slice(1).map(line)].join('\n');
        }
        table = null;
        block();
      }
    } else if (tag === 'tr' && table) {
      if (!close) table.row = []; else { table.rows.push(table.row ?? []); table.row = null; }
    } else if ((tag === 'td' || tag === 'th') && table) {
      if (!close) marks.push({ kind: 'cell', at: out.length }); else {
        const mk = marks.findLast((x) => x.kind === 'cell');
        if (mk) {
          marks.splice(marks.lastIndexOf(mk), 1);
          (table.row ??= []).push(out.slice(mk.at).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim());
          out = out.slice(0, mk.at);
        }
      }
    }
  }

  let md = out
    .replace(/\*\*\s*\*\*|(?<![\\_])__(?!_)|(?<!`)``(?!`)/g, '') // empty emphasis and inline code, not ``` fences
    .split('\n').map((l) => l.replace(/[ \t]+$/, '')).join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (title && !/^# /m.test(md)) md = `# ${title}\n\n${md}`;
  return `${md}\n`;
}
