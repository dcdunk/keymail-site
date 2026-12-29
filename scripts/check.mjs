// Site checks, no dependencies: node scripts/check.mjs
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const root = join(import.meta.dirname, '..', 'public');
const latest = 'https://github.com/dcdunk/keymail-app/releases/latest';
const pages = readdirSync(root, { recursive: true }).filter(f => f.endsWith('.html'));
assert.ok(pages.length >= 5, 'expected at least five pages');

for (const page of pages) {
  const html = readFileSync(join(root, page), 'utf8');
  // Every link, script and image on this site points at a file that exists.
  for (const [, url] of html.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
    const file = join(root, decodeURI(url.split(/[?#]/)[0]));
    const target = existsSync(file) && statSync(file).isDirectory() ? join(file, 'index.html') : file;
    assert.ok(existsSync(target), `${page}: broken link ${url}`);
  }
  // Download buttons never pin a version.
  assert.ok(!html.includes('/releases/download/'), `${page}: a download link is pinned to one version`);
  assert.ok(html.includes(`href="${latest}"`), `${page}: no link to the latest release`);
  assert.ok(html.includes('<script src="/download.js" defer></script>'), `${page}: download.js is not loaded`);
}

// What a click on a download button does, for a given GitHub answer.
const js = readFileSync(join(root, 'download.js'), 'utf8');
async function click(fetch, event = {}) {
  let handler, prevented = false;
  const location = { href: 'start' };
  const a = { href: latest, addEventListener: (_, f) => { handler = f; } };
  vm.runInNewContext(js, { document: { querySelectorAll: () => [a] }, location, fetch, AbortSignal });
  await handler({ preventDefault() { prevented = true; }, ...event });
  return { href: location.href, prevented };
}
const answer = assets => async () => ({ ok: true, json: async () => ({ assets }) });
const zip = { name: 'Keymail-9.9.9.zip', browser_download_url: 'zip-url' };
assert.equal((await click(answer([{ name: 'appcast.xml', browser_download_url: 'no' }, zip]))).href, 'zip-url');
assert.equal((await click(answer([]))).href, latest, 'no zip: open the release page');
assert.equal((await click(async () => ({ ok: false }))).href, latest, 'rate limited: open the release page');
assert.equal((await click(async () => { throw new Error('offline'); })).href, latest, 'no answer: open the release page');
assert.deepEqual(await click(answer([zip]), { metaKey: true }), { href: 'start', prevented: false }, 'Cmd-click is left alone');

console.log(`ok: ${pages.length} pages`);
