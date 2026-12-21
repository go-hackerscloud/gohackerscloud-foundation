/**
 * Browser qualification of ACTUAL Astro-rendered entry components.
 * All browser traffic is intercepted; synthetic authority state only.
 * No real TLS transport, Auth, Voice provider, source app service or credentials.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { SOURCE } from './source.mjs';

const require = createRequire(import.meta.url);
const modulePath = process.argv[2];
assert.ok(modulePath, 'Provide the disposable Playwright installation path');
const { chromium } = require(modulePath);
const build = new URL('../../node_modules/.cache/ghc-voice-entry-qualification/', import.meta.url);
const blocked = readFileSync(new URL('blocked/index.html', build), 'utf8');
const matched = readFileSync(new URL('matched/index.html', build), 'utf8');
const VOICE = 'https://voice-ai.ghc.test/';
const SOURCE_URL = SOURCE.origin + SOURCE.path;
const sourceCookie = '__Host-ghc-p231-source';
const voiceCookie = '__Host-ghc-p231-voice';
const sourceValue = 'synthetic-source-' + SOURCE.id;
const voiceValue = 'synthetic-voice-only';
const linkName = 'Open Voice qualification workspace';
const headers = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};
assert.doesNotMatch(blocked, /data-ghc-voice-assistant-entry=|href="https:\/\/voice-ai\.ghc\.test\//);
assert.equal((matched.match(/data-ghc-voice-assistant-entry="qualification-only"/g) || []).length, 1);
assert.match(matched, /href="https:\/\/voice-ai\.ghc\.test\//);
assert.doesNotMatch(matched, /<iframe\b|<script\b|https:\/\/[^" ]*gohackerscloud\.com/i);
const cookie = (raw, name, value) => (raw || '').split(/;\s*/).filter(part => part.startsWith(name + '=')).length === 1 &&
  (raw || '').split(/;\s*/).includes(name + '=' + value);
const statusBody = label => '<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><title>Voice fixture</title><h1>Voice fixture: ' + label + '</h1></html>';

const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
    const state = { source: 'matched', voice: 'matched', revoked: false };
    const seen = [];
    const unexpected = [];
    const seed = (origin, name, value) => context.addCookies([{ url: origin, name, value, httpOnly: true, secure: true, sameSite: 'Lax' }]);
    try {
      // No route is ever continued or fetched. Source and Voice response
      // decisions are local fixtures, not real Auth or RC2 verification.
      await context.route('**/*', async route => {
        const request = route.request();
        const url = request.url();
        const reqHeaders = await request.allHeaders();
        seen.push({ url, cookie: reqHeaders.cookie || '', referer: reqHeaders.referer || '' });
        if (request.method() === 'GET' && url === SOURCE_URL) {
          const authenticated = cookie(reqHeaders.cookie, sourceCookie, sourceValue);
          const permitted = authenticated && state.source === 'matched' && !state.revoked;
          return route.fulfill({ status: SOURCE.id === 'academy' && !authenticated ? 401 : 200, headers, body: permitted ? matched : blocked });
        }
        if (request.method() === 'GET' && url === VOICE) {
          const permitted = cookie(reqHeaders.cookie, voiceCookie, voiceValue) && state.voice === 'matched' && !state.revoked;
          const status = state.voice === 'unavailable' ? 503 : permitted ? 200 : 401;
          return route.fulfill({ status, headers, body: statusBody(status === 503 ? 'unavailable' : permitted ? 'authorized' : 'sign-in required') });
        }
        if (url === SOURCE_URL + '?enable=1&return=https%3A%2F%2Fwrong.test') {
          return route.fulfill({ status: 404, headers, body: blocked });
        }
        unexpected.push(url);
        return route.abort('blockedbyclient');
      });
      const page = await context.newPage();
      const link = page.getByRole('link', { name: linkName, exact: true });
      const sourcePage = async (visible, expectedStatus = 200) => {
        const response = await page.goto(SOURCE_URL, { waitUntil: 'domcontentloaded' });
        assert.equal(response.status(), expectedStatus);
        assert.equal(await link.count(), visible ? 1 : 0);
        assert.equal(await page.getByRole('heading', {name:'Learning workspace fixture'}).isVisible(), true);
        assert.equal(await page.locator('iframe,form,input,script').count(), 0);
      };
      const voicePage = async (label, code) => {
        const response = await page.goto(VOICE, { waitUntil: 'domcontentloaded' });
        assert.equal(response.status(), code);
        assert.equal(await page.getByRole('heading', { name: 'Voice fixture: ' + label }).isVisible(), true);
      };
      await sourcePage(false, SOURCE.id === 'academy' ? 401 : 200);
      await seed(SOURCE.origin + '/', sourceCookie, 'wrong-product-scope');
      await sourcePage(false, SOURCE.id === 'academy' ? 401 : 200);
      await seed(SOURCE.origin + '/', sourceCookie, sourceValue);
      for (const rejection of ['unentitled', 'wrong-scope', 'expired', 'unavailable', 'revoked']) {
        state.source = rejection;
        await sourcePage(false);
      }
      state.source = 'matched';
      await sourcePage(true);
      assert.equal(await link.getAttribute('href'), VOICE);
      assert.equal(await link.getAttribute('referrerpolicy'), 'no-referrer');
      assert.equal(await link.getAttribute('rel'), 'noreferrer');
      assert.equal(await link.getAttribute('target'), null);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      const box = await link.boundingBox();
      assert.ok(box && box.height >= 44 && box.x >= 0 && box.x + box.width <= viewport.width + 1);
      // Query parameters cannot activate the source route or select a redirect.
      const tampered = await page.goto(SOURCE_URL + '?enable=1&return=https%3A%2F%2Fwrong.test');
      assert.equal(tampered.status(), 404);
      assert.equal(await link.count(), 0);
      await sourcePage(true);
      // Real keyboard navigation from compiled presentation, no token/query/referrer.
      await link.focus();
      await link.press('Enter');
      await page.waitForURL(VOICE);
      assert.equal(await page.getByRole('heading', { name: 'Voice fixture: sign-in required' }).isVisible(), true);
      const firstVoice = seen.findLast(item => item.url === VOICE);
      assert.equal(firstVoice.cookie, '');
      assert.equal(firstVoice.referer, '');
      assert.equal(await page.evaluate(() => document.cookie), '');
      // Copying a source credential into the Voice cookie still cannot grant Voice.
      await seed(VOICE, voiceCookie, sourceValue);
      await voicePage('sign-in required', 401);
      // Separate synthetic Voice credential succeeds ONLY in this fixture.
      await seed(VOICE, voiceCookie, voiceValue);
      await voicePage('authorized', 200);
      const scoped = await context.cookies();
      for (const [name, host] of [[sourceCookie, new URL(SOURCE.origin).hostname], [voiceCookie, new URL(VOICE).hostname]]) {
        const entry = scoped.find(item => item.name === name);
        assert.ok(entry && entry.domain === host && entry.path === '/' && entry.secure && entry.httpOnly && entry.sameSite === 'Lax');
      }
      assert.equal(await page.evaluate(() => document.cookie), '');
      assert.ok(seen.filter(item => item.url === VOICE).every(item => !item.cookie.includes(sourceCookie + '=')));
      // Distinct local cookie removal is not central revocation.
      await context.clearCookies({ name: voiceCookie });
      await voicePage('sign-in required', 401);
      await sourcePage(true);
      await seed(VOICE, voiceCookie, voiceValue);
      await context.clearCookies({ name: sourceCookie });
      await sourcePage(false, SOURCE.id === 'academy' ? 401 : 200);
      await voicePage('authorized', 200);
      await seed(SOURCE.origin + '/', sourceCookie, sourceValue);
      // Fixture authority outage and central revocation close both paths.
      state.voice = 'unavailable';
      await voicePage('unavailable', 503);
      state.source = 'unavailable';
      await sourcePage(false);
      state.voice = 'matched'; state.source = 'matched'; state.revoked = true;
      await voicePage('sign-in required', 401);
      await sourcePage(false);
      assert.ok(seen.filter(item => item.url === SOURCE_URL).every(item => !item.cookie.includes(voiceCookie + '=')));
      assert.deepEqual(unexpected, []);
      console.log('PASS: ' + SOURCE.id + ' native Astro entry, scoped synthetic denial, cookie/referrer isolation, independent Voice entry, local removal, outage/revocation at ' + viewport.width + 'px');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log('P23_1_NATIVE_BROWSER_FIXTURE=PASS; PRODUCTION_DEPLOYMENT_AUTHORIZED=false; LEARNER_ACTIVATION_AUTHORIZED=false');
