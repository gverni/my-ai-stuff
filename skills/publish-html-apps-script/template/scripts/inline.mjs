/**
 * Turn any HTML file into ONE self-contained src/Index.html for Apps Script.
 *
 * Apps Script serves a single HTML string, so relative files (css, js, images,
 * fonts) do not exist at runtime. This script inlines them:
 *   <link rel="stylesheet" href="x.css">  -> <style>
 *   <script src="x.js"></script>          -> inline <script>
 *   src= / poster= / href= (icons)        -> data: URI
 *   url(...) inside CSS                   -> data: URI
 * Remote (http/https/\/\/), data:, #anchor, mailto: and similar are left alone.
 * Anything local that cannot be found is reported as a warning.
 *
 * Usage: npm run inline -- <source.html> [output.html]   (default output: src/Index.html)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.json': 'application/json',
};

const isRemote = (u) => !u || /^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(u.trim());

export function inlineHtml(sourcePath) {
  const warnings = [];
  const baseDir = path.dirname(path.resolve(sourcePath));

  const resolve = (ref, dir) => {
    const clean = decodeURI(ref.split('#')[0].split('?')[0]);
    const p = path.resolve(dir, clean);
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) { warnings.push(`not found: ${ref}`); return null; }
    return p;
  };
  const dataUri = (p) => {
    const mime = MIME[path.extname(p).toLowerCase()] || 'application/octet-stream';
    return `data:${mime};base64,${fs.readFileSync(p).toString('base64')}`;
  };

  // url(...) in CSS, resolved against the CSS file's own folder.
  const inlineCssUrls = (css, dir) =>
    css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, ref) => {
      if (isRemote(ref)) return m;
      const p = resolve(ref, dir);
      return p ? `url("${dataUri(p)}")` : m;
    });

  let html = fs.readFileSync(sourcePath, 'utf8');

  // Inline <style> blocks and style="" attributes with url(...)
  html = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (m, open, css, close) => open + inlineCssUrls(css, baseDir) + close);
  html = html.replace(/\bstyle\s*=\s*(["'])([^"']*url\([^"']*)\1/gi,
    (m, q, css) => `style=${q}${inlineCssUrls(css, baseDir)}${q}`);

  // Stylesheets
  html = html.replace(/<link\b[^>]*>/gi, (tag) => {
    if (!/rel\s*=\s*["']?stylesheet/i.test(tag)) return tag;
    const href = tag.match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href || isRemote(href)) return tag;
    const p = resolve(href, baseDir);
    if (!p) return tag;
    return `<style>\n${inlineCssUrls(fs.readFileSync(p, 'utf8'), path.dirname(p))}\n</style>`;
  });

  // Scripts (keep type="module" etc.; drop src)
  html = html.replace(/<script\b([^>]*)\bsrc\s*=\s*["']([^"']+)["']([^>]*)>\s*<\/script>/gi,
    (tag, pre, src, post) => {
      if (isRemote(src)) return tag;
      const p = resolve(src, baseDir);
      if (!p) return tag;
      const attrs = `${pre} ${post}`.replace(/\s+/g, ' ').trim();
      // A literal "</script" inside the code would end the tag early.
      const code = fs.readFileSync(p, 'utf8').replace(/<\/script/gi, '<\\/script');
      return `<script${attrs ? ' ' + attrs : ''}>\n${code}\n</script>`;
    });

  // Media and icon references
  html = html.replace(/\b(src|poster|href)\s*=\s*(["'])([^"']+)\2/gi, (m, attr, q, ref) => {
    if (isRemote(ref)) return m;
    // Only embed assets; leave local page links (other .html) for the warning below.
    if (attr.toLowerCase() === 'href' && !MIME[path.extname(ref.split(/[?#]/)[0]).toLowerCase()]) return m;
    const p = resolve(ref, baseDir);
    return p ? `${attr}=${q}${dataUri(p)}${q}` : m;
  });

  // srcset
  html = html.replace(/\bsrcset\s*=\s*(["'])([^"']+)\1/gi, (m, q, val) => {
    const parts = val.split(',').map((s) => s.trim()).filter(Boolean).map((item) => {
      const [ref, ...rest] = item.split(/\s+/);
      if (isRemote(ref)) return item;
      const p = resolve(ref, baseDir);
      return p ? [dataUri(p), ...rest].join(' ') : item;
    });
    return `srcset=${q}${parts.join(', ')}${q}`;
  });

  // Remaining local page links will 404 inside Apps Script.
  for (const m of html.matchAll(/\bhref\s*=\s*["']([^"'#][^"']*\.html?(?:[?#][^"']*)?)["']/gi)) {
    if (!isRemote(m[1])) warnings.push(`link to another page will not work on Apps Script: ${m[1]}`);
  }
  return { html, warnings };
}

// CLI
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [src, out] = process.argv.slice(2);
  if (!src) { console.error('Usage: npm run inline -- <source.html> [output.html]'); process.exit(1); }
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dest = path.resolve(out || path.join(root, 'src', 'Index.html'));
  const { html, warnings } = inlineHtml(src);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html);
  const kb = Math.round(Buffer.byteLength(html) / 1024);
  console.log(`wrote ${path.relative(process.cwd(), dest)} (${kb} KB)`);
  if (kb > 4096) console.warn('warning: file is large (>4 MB). Apps Script may be slow or reject it; compress images.');
  for (const w of warnings) console.warn(`warning: ${w}`);
}
