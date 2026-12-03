const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const RETIRED_PAGES = [
  'az-code-review.html',
  'best-ai-tools-2026.html',
  'crypto-for-beginners.html',
  'how-to-make-money-with-ai.html',
  'save-500-this-month.html',
  'what-is-affiliate-marketing.html',
];
const BANNED_HREF = /\/go\/|voltpick-tracker|onrender\.com|digistore24|coinbase\.com/i;
const DISCLOSURE = /As an Amazon Associate I earn from qualifying purchases/i;
const HREF_RE = /\b(?:href|src|content)=["']([^"']+)["']/gi;
const htmlFiles = fs.readdirSync(ROOT).filter((name) => name.endsWith('.html'));

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function hrefs(html) {
  return Array.from(html.matchAll(HREF_RE), (m) => m[1]);
}

test('retired off-niche pages stay noindex stubs and stay out of the sitemap', () => {
  const sitemap = read('sitemap.xml');
  assert.equal(fs.existsSync(path.join(ROOT, 'sitemap_2.xml')), false, 'stale sitemap_2.xml should be removed');
  for (const page of RETIRED_PAGES) {
    const html = read(page);
    assert.match(html, /<meta\s+name="robots"\s+content="noindex,follow"/i, page + ' should be noindex');
    assert.match(html, /<link\s+rel="canonical"/i, page + ' should have a canonical to an on-niche page');
    assert.match(html, /This (page has been|legacy page has been) retired/i, page);
    assert.doesNotMatch(sitemap, new RegExp(page.replace('.', '\\.')), page + ' should not be in sitemap.xml');
    assert.match(html, /href="https:\/\/getvoltpick\.com\//, page + ' canonical must use getvoltpick.com');
  }
});

test('nav, homepage, directory, sitemap and footer do not link to retired pages', () => {
  const discoverable = htmlFiles.filter((name) => !RETIRED_PAGES.includes(name));
  const offenders = [];
  for (const page of ['sitemap.xml', 'robots.txt', ...discoverable]) {
    const text = read(page);
    for (const retired of RETIRED_PAGES) {
      if (text.includes(retired)) offenders.push(page + ' -> ' + retired);
    }
  }
  assert.deepEqual(offenders, []);
});

test('site HTML has no /go/, tracker, Digistore24 or Coinbase links', () => {
  const offenders = [];
  for (const page of htmlFiles) {
    for (const href of hrefs(read(page))) {
      if (BANNED_HREF.test(href)) offenders.push(page + ' -> ' + href);
    }
  }
  assert.deepEqual(offenders, []);
});

test('FTC/Amazon Associates disclosure remains on the homepage and disclosure page', () => {
  assert.match(read('index.html'), DISCLOSURE);
  assert.match(read('affiliate-disclosure.html'), DISCLOSURE);
});

test('homepage keeps the getvoltpick.com Search Console verification tag', () => {
  assert.match(read('index.html'), /<meta name="google-site-verification" content="Xd42zVBUfCdMYVkIh33I-ZXGpYYAuM-775ER4k-RcUQ"/);
});

test('robots.txt points only at the current sitemap', () => {
  const robots = read('robots.txt');
  assert.match(robots, /Sitemap:\s*https:\/\/getvoltpick\.com\/sitemap\.xml/);
  assert.doesNotMatch(robots, /sitemap_2/);
});
