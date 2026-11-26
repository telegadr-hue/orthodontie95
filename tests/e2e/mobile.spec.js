'use strict';
const { test, expect } = require('@playwright/test');
const { stubDoctolib, DOCTOLIB_RE } = require('./helpers');

test.describe('Mobile', () => {
  test('le menu mobile s’ouvre, déroule les traitements et navigue', async ({ page }) => {
    await page.goto('/');
    const toggle = page.locator('[data-menu-toggle]');
    await expect(toggle).toBeVisible();
    await expect(page.locator('#menu')).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#menu')).toBeVisible();
    // Sous-menu Traitements
    await page.locator('#menu').getByRole('button', { name: 'Traitements' }).click();
    const sub = page.locator('#sub-traitements');
    await expect(sub).toBeVisible();
    await sub.getByRole('link', { name: 'Disjoncteur maxillaire' }).click();
    await expect(page).toHaveURL(/disjoncteur-maxillaire-enfant-montmorency/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('disjoncteur');
    // Fermeture par la touche Échap
    await page.locator('[data-menu-toggle]').click();
    await expect(page.locator('#menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu')).toBeHidden();
  });

  test('le bouton « Prendre rendez-vous » reste visible et cliquable quand la bulle est ouverte', async ({ page, context }) => {
    await stubDoctolib(context);
    await page.goto('/');
    const rdv = page.locator('.mobile-bar [data-rdv]');
    // À l'arrivée, le bouton Doctolib du haut de page suffit : pas de doublon dans la barre
    await expect(page.locator('main [data-rdv]').first()).toBeInViewport();
    await expect(rdv).toBeHidden();
    await expect(page.locator('.mobile-bar [data-q-open]')).toBeVisible();
    await page.mouse.wheel(0, 1200);
    await expect(rdv).toBeVisible();
    await expect(rdv).toHaveAttribute('href', DOCTOLIB_RE);
    await page.locator('.mobile-bar [data-q-open]').click();
    await expect(page.locator('#q-panel')).toBeVisible();
    await expect(page.getByText('Ne saisissez aucune donnée personnelle ou de santé')).toBeVisible();
    // Rien ne recouvre le bouton : c'est bien lui qui reçoit le clic
    const box = await rdv.boundingBox();
    const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[data-rdv]')?.className, [box.x + box.width / 2, box.y + box.height / 2]);
    expect(hit).toContain('mobile-rdv');
    const [popup] = await Promise.all([page.waitForEvent('popup'), rdv.click()]);
    await expect(popup).toHaveURL(DOCTOLIB_RE);
  });

  test('pas de défilement horizontal sur les pages principales', async ({ page }) => {
    for (const url of ['/', '/traitements-orthodontie-montmorency', '/parcours-de-soins-orthodontie-montmorency', '/honoraires-tarifs-orthodontie-montmorency', '/contact', '/questions-frequentes', '/blog']) {
      await page.goto(url);
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(sw, url).toBeLessThanOrEqual(cw);
    }
  });
});
