'use strict';
const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

// Contrôle automatique d'accessibilité (WCAG 2.2 niveau AA) sur les pages principales
const urls = ['/', '/cabinet-orthodontie-montmorency', '/traitements-orthodontie-montmorency', '/invisalign-aligneurs-invisibles-montmorency',
  '/parcours-de-soins-orthodontie-montmorency', '/preparer-premiere-consultation-orthodontiste', '/honoraires-tarifs-orthodontie-montmorency',
  '/questions-frequentes', '/contact', '/urgences-appareil-orthodontique', '/blog'];

for (const url of urls) {
  test(`accessibilité WCAG 2.2 AA : ${url}`, async ({ page }) => {
    await page.goto(url);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(900);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}
