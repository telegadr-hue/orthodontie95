'use strict';
const { test, expect } = require('@playwright/test');

test('la bulle Q s’ouvre seule à l’arrivée, sans prendre le focus, une seule fois par onglet', async ({ page }) => {
  await page.goto('/?bulle=1');
  await expect(page.locator('#q-panel')).toBeVisible({ timeout: 5000 });
  const focused = await page.evaluate(() => document.activeElement && document.activeElement.closest('#q-panel') !== null);
  expect(focused).toBe(false);
  await page.locator('[data-q-close]').click();
  await expect(page.locator('#q-panel')).toBeHidden();
  // Page suivante dans le même onglet : elle ne se rouvre pas
  await page.goto('/contact');
  await page.waitForTimeout(1800);
  await expect(page.locator('#q-panel')).toBeHidden();
});

test('la bulle Q reste en bas à droite, même avec une conversation en cours', async ({ page }) => {
  await page.goto('/contact');
  await page.evaluate(() => sessionStorage.setItem('q-conversation', JSON.stringify({ items: [{ u: 'Bonjour' }], history: [] })));
  await page.reload();
  await expect(page.locator('.q-fab')).toHaveClass(/has-convo/);
  for (const y of [0, 100000]) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    const box = await page.locator('.q-fab').boundingBox();
    const vp = page.viewportSize();
    expect(vp.width - (box.x + box.width)).toBeLessThan(40);
    expect(vp.height - (box.y + box.height)).toBeLessThan(40);
  }
});
