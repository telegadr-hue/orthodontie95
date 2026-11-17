'use strict';
const { test, expect } = require('@playwright/test');
const { login } = require('./helpers');

async function askBubble(page, question) {
  await page.goto('/contact');
  await page.locator('.q-fab').click();
  await page.locator('#q-input').fill(question);
  await page.locator('#q-input').press('Enter');
  const last = page.locator('.q-log .q-bot').last();
  await expect(last).not.toHaveClass(/q-typing/);
  return last;
}

test('une correction publiée dans la FAQ est reprise par la bulle (réponse officielle mot pour mot)', async ({ page, context }) => {
  const visitor = await (await context.browser().newContext()).newPage();
  let answer = await askBubble(visitor, 'Combien coûte la première consultation ?');
  await expect(answer).toContainText('La première consultation est à 23 €');
  await expect(answer).toContainText('Réponse officielle du cabinet');

  await login(page);
  await page.goto('/admin/faq');
  await page.getByRole('link', { name: /Combien coûte la première consultation/ }).click();
  await page.getByLabel('Réponse', { exact: true }).fill('La première consultation est à 30 € (tarif test). Le bilan complet est à 180 €.');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page.getByText('Brouillon enregistré')).toBeVisible();

  // Test de la bulle avec le brouillon dans l'administration
  await page.getByLabel('Question', { exact: true }).last().fill('Combien coûte la première consultation ?');
  await page.getByRole('button', { name: 'Tester' }).click();
  await expect(page.locator('[data-chat-test-out]')).toContainText('30 € (tarif test)');

  // Le public voit toujours l'ancienne réponse
  answer = await askBubble(visitor, 'Combien coûte la première consultation ?');
  await expect(answer).toContainText('23 €');

  // Publication → nouvelle réponse immédiatement
  await page.getByRole('button', { name: 'Publier' }).click();
  await expect(page.getByText('Publié : la modification est en ligne.')).toBeVisible();
  answer = await askBubble(visitor, 'Combien coûte la première consultation ?');
  await expect(answer).toContainText('30 € (tarif test)');
  await visitor.goto('/questions-frequentes');
  await expect(visitor.locator('.faq-groups')).toContainText('30 € (tarif test)');
});

test('une réponse non officielle corrigée est utilisée par l’assistant (Groq simulé)', async ({ page, context }) => {
  const visitor = await (await context.browser().newContext()).newPage();
  await login(page);
  await page.goto('/admin/faq');
  await page.getByRole('link', { name: /Quels traitements propose le cabinet/ }).click();
  await page.getByLabel('Réponse', { exact: true }).fill('Le cabinet propose les bagues, les aligneurs et désormais la technique TEST-CORRECTION.');
  await page.getByRole('button', { name: 'Publier' }).click();
  await expect(page.getByText('Publié : la modification est en ligne.')).toBeVisible();
  const answer = await askBubble(visitor, 'Quels traitements propose le cabinet ?');
  await expect(answer).toContainText('TEST-CORRECTION');
  await expect(answer).not.toContainText('Réponse officielle');
});

test('désactiver une question la retire de la FAQ publique', async ({ page, context }) => {
  const visitor = await (await context.browser().newContext()).newPage();
  await login(page);
  await page.goto('/admin/faq');
  await page.getByRole('link', { name: /Qu’est-ce que la contention/ }).click();
  await page.getByRole('button', { name: 'Désactiver' }).click();
  await visitor.goto('/questions-frequentes');
  await expect(visitor.locator('.faq-groups')).not.toContainText('Qu’est-ce que la contention');
  await page.getByRole('button', { name: 'Réactiver' }).click();
  await visitor.goto('/questions-frequentes');
  await expect(visitor.locator('.faq-groups')).toContainText('Qu’est-ce que la contention');
});

test('la bulle bloque les données personnelles sans les envoyer', async ({ page }) => {
  const answer = await askBubble(page, 'Bonjour, je m’appelle Marie, mon numéro est 06 12 34 56 78');
  await expect(answer).toContainText('n\'a pas été envoyé');
});
