import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { localUrl } from './local-guards.mjs';

const base = localUrl(process.env.LIBRARYHUB_TEST_APP_URL ?? 'http://localhost:3000', {
  label: 'LIBRARYHUB_TEST_APP_URL', ports: [3000, 3100],
}).origin;
let ready;
for (let attempt = 0; attempt < 12; attempt++) {
  ready = await fetch(base + '/api/v1/health').catch(() => null);
  if (ready) break;
  await new Promise(resolve => setTimeout(resolve, 1000));
}
assert.equal(ready?.status, 200, 'LibraryHub liveness failed.');
assert.deepEqual(await ready.json(), { status: 'ok' });
const privateData = await fetch(base + '/api/v1/books');
assert.equal(privateData.status, 401, 'An anonymous request must be denied. Check the server configuration if the result is 503.');
assert.equal((await privateData.json()).error.code, 'AUTH_REQUIRED');
assert.equal(privateData.headers.get('cache-control'), 'private, no-store');
const denied = await fetch(base + '/api/v1/books', { method: 'POST', headers: { Origin: 'https://foreign.example' } });
assert.equal(denied.status, 403);
assert.equal((await denied.json()).error.code, 'ORIGIN_FORBIDDEN');
console.log('Passed liveness, anonymous API denial, and Origin denial.');

if (process.argv.includes('--browser')) {
  const executablePath = process.env.LIBRARYHUB_BROWSER_EXECUTABLE;
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/dashboard');
    await page.getByRole('heading', { name: 'Staff sign in' }).waitFor();
    assert.match(page.url(), /\/login/);
    await page.getByRole('button', { name: 'Show password' }).click();
    assert.equal(await page.getByLabel('Password', { exact: true }).getAttribute('type'), 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    assert.equal(await page.getByLabel('Password', { exact: true }).getAttribute('type'), 'password');
    const takeScreenshots = process.argv.includes('--screenshots');
    if (takeScreenshots) {
      await mkdir('tmp/smoke', { recursive: true });
      await page.screenshot({ path: 'tmp/smoke/desktop-login.png' });
    }
    await page.setViewportSize({ width: 360, height: 780 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    assert.match(await page.locator('.login-intro h1').textContent(), /library\s+workspace/);
    if (takeScreenshots) await page.screenshot({ path: 'tmp/smoke/mobile-login.png', fullPage: true });
    assert.deepEqual(errors, []);
    console.log('Passed browser redirect, password toggle, and 360px sign-in layout.');
  } finally {
    await browser.close();
  }
}
