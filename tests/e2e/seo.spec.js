'use strict';
const { test, expect } = require('@playwright/test');

test('indexation désactivée pendant la validation, métadonnées propres à chaque page', async ({ page, request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /');
  const res = await request.get('/');
  expect(res.headers()['x-robots-tag']).toContain('noindex');
  const titles = new Set();
  for (const url of ['/', '/cabinet-orthodontie-montmorency', '/traitements-orthodontie-montmorency', '/invisalign-aligneurs-invisibles-montmorency', '/contact']) {
    await page.goto(url);
    const t = await page.title();
    expect(t.length).toBeGreaterThan(20);
    titles.add(t);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{60,}/);
    await expect(page.locator('h1')).toHaveCount(1);
  }
  expect(titles.size).toBe(5);
});

test('redirections permanentes des anciennes adresses', async ({ request }) => {
  const r = await request.get('/faq', { maxRedirects: 0 });
  expect(r.status()).toBe(301);
  expect(r.headers().location).toBe('/questions-frequentes');
  const p = await request.get('/post/ancien-article', { maxRedirects: 0 });
  expect(p.status()).toBe(301);
});
