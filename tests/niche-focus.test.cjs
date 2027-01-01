const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const REMOVED_PAGES = [
  'az-code-review.html',
  'best-ai-tools-2026.html',
  'crypto-for-beginners.html',
  'how-to-make-money-with-ai.html',
  'save-500-this-month.html',
  'what-is-affiliate-marketing.html',
  'books.html',
  'grandfathers-watch.html',
  'digital-tools.html',
  'guides/payday-reset-budget.html',
  'pet-gear.html',
  'dog-walking-essentials.html',
  'cat-litter-organization.html',
  'pet-travel-car-gear.html',
  'pet-grooming-deshedding-tools.html',
  'pet-slow-feeders-water-fountains.html',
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

test('removed and retired pages are deleted and stay out of the sitemap', () => {
  const sitemap = read('sitemap.xml');
  assert.equal(fs.existsSync(path.join(ROOT, 'sitemap_2.xml')), false, 'stale sitemap_2.xml should be removed');
  for (const page of REMOVED_PAGES) {
    assert.equal(fs.existsSync(path.join(ROOT, page)), false, page + ' should be deleted');
    assert.doesNotMatch(sitemap, new RegExp(page.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), page + ' should not be in sitemap.xml');
  }
});

test('remaining pages, sitemap and robots do not link to removed pages', () => {
  const offenders = [];
  const pages = htmlFiles.concat(
    fs.existsSync(path.join(ROOT, 'guides'))
      ? fs.readdirSync(path.join(ROOT, 'guides')).filter((name) => name.endsWith('.html')).map((name) => 'guides/' + name)
      : []
  );
  for (const page of ['sitemap.xml', 'robots.txt', ...pages]) {
    const text = read(page);
    for (const removed of REMOVED_PAGES) {
      if (text.includes(removed)) offenders.push(page + ' -> ' + removed);
    }
    if (/pageandhome\.com|petcrewpick\.com|payhip\.com/i.test(text)) offenders.push(page + ' -> off-site leftover');
  }
  assert.deepEqual(offenders, []);
});

test('custom 404 points visitors to kitchen, home and home office guides', () => {
  const html = read('404.html');
  assert.match(html, /kitchen, home, and home office/i);
  assert.match(html, /voltpick-blog\.html#home-kitchen/);
  assert.match(html, /voltpick-blog\.html#office/);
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
