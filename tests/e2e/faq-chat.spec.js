'use strict';
const { test, expect } = require('@playwright/test');
const { login } = require('./helpers');

async function askBubble(page, question) {
  // Chaque appel démarre une nouvelle conversation (la conversation est sinon conservée dans l'onglet)
  await page.goto('/contact');
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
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

test('apprentissage : une conversation corrigée dans l’administration est reprise par Q', async ({ page, context }) => {
  const visitor = await (await context.browser().newContext()).newPage();
  let answer = await askBubble(visitor, 'Proposez-vous des séances le dimanche matin ?');
  await expect(answer).toBeVisible();

  await login(page);
  await page.goto('/admin');
  await expect(page.getByRole('link', { name: /conversation\(s\) à relire/ })).toBeVisible();
  await page.goto('/admin/conversations');
  const card = page.locator('.a-conv', { hasText: 'Proposez-vous des séances le dimanche matin ?' });
  await card.getByRole('link', { name: 'Corriger' }).click();
  await page.getByLabel('Bonne réponse').fill('Non, le cabinet est fermé le dimanche (réponse corrigée).');
  await page.getByRole('button', { name: 'Enregistrer : Q répondra ainsi' }).click();
  await expect(page.locator('.a-flash')).toContainText('Correction enregistrée');

  answer = await askBubble(visitor, 'Proposez-vous des séances le dimanche matin ?');
  await expect(answer).toContainText('réponse corrigée');
  await expect(answer).toContainText('Réponse officielle du cabinet');
  // Réponse réservée à la bulle : absente de la page publique
  await visitor.goto('/questions-frequentes');
  await expect(visitor.locator('.faq-groups')).not.toContainText('réponse corrigée');
});

test('réglages de Q : les informations internes sont utilisées sans être publiées', async ({ page, context }) => {
  const visitor = await (await context.browser().newContext()).newPage();
  await login(page);
  await page.goto('/admin/assistant');
  await page.getByLabel('Informations validées par le cabinet').fill('Paiement accepté : carte bancaire, chèque et espèces.');
  await page.getByLabel(/Autoriser Q à expliquer des notions générales/).check();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  const answer = await askBubble(visitor, 'Le paiement par carte bancaire est-il accepté ?');
  await expect(answer).toContainText('carte bancaire, chèque et espèces');
  await visitor.goto('/questions-frequentes');
  await expect(visitor.locator('main')).not.toContainText('espèces');
});

test('Q propose des boutons : page utile, rendez-vous Doctolib, page liée choisie dans l’admin', async ({ page, context }) => {
  const visitor = await (await context.browser().newContext()).newPage();
  // Intention de rendez-vous → bouton Doctolib
  let answer = await askBubble(visitor, 'Comment prendre rendez-vous ?');
  let chips = answer.locator('xpath=following-sibling::div[contains(@class,"q-actions")][1]');
  await expect(chips.locator('.q-chip-rdv')).toHaveAttribute('href', /doctolib/);
  // Question de tarif → page Honoraires
  answer = await askBubble(visitor, 'Combien coûte un traitement Invisalign ?');
  chips = answer.locator('xpath=following-sibling::div[contains(@class,"q-actions")][1]');
  await expect(chips.locator('.q-chip-page')).toHaveText('Voir : Honoraires');
  await expect(chips.locator('.q-chip-page')).toHaveAttribute('href', '/honoraires-tarifs-orthodontie-montmorency');

  // Le cabinet choisit la page proposée pour une question de la FAQ
  await login(page);
  await page.goto('/admin/faq');
  await page.getByRole('link', { name: /Comment prendre rendez-vous/ }).click();
  await page.getByLabel('Page proposée sous la réponse de Q').selectOption('premiere');
  await page.getByRole('button', { name: 'Publier' }).click();
  answer = await askBubble(visitor, 'Comment prendre rendez-vous ?');
  chips = answer.locator('xpath=following-sibling::div[contains(@class,"q-actions")][1]');
  await expect(chips.locator('.q-chip-page')).toHaveAttribute('href', '/preparer-premiere-consultation-orthodontiste');
});

test('conversation : Q pose une question utile, propose des réponses en un clic et garde le fil', async ({ page }) => {
  await page.goto('/contact');
  await page.locator('.q-fab').click();
  await page.locator('#q-input').fill('Je voudrais un traitement discret');
  await page.locator('#q-input').press('Enter');
  const choices = page.locator('.q-choices button');
  await expect(choices).toHaveText(['Pour moi', 'Pour mon enfant']);
  await expect(page.locator('.q-log .q-bot').last()).toContainText('pour vous ou pour votre enfant');
  await choices.first().click();
  await expect(page.locator('.q-log .q-user').last()).toHaveText('Pour moi');
  const answer = page.locator('.q-log .q-bot').last();
  await expect(answer).toContainText('aligneurs transparents');
  // L'historique de la conversation a bien été transmis
  await expect(answer).toContainText('contexte : 2 messages');
  await expect(page.locator('.q-choices')).toHaveCount(0);
});

test('quota Groq : bascule sur un autre modèle, sinon message « très sollicité » avec bouton Réessayer', async ({ page }) => {
  // Un modèle saturé : Q répond grâce à un autre modèle disponible
  let answer = await askBubble(page, 'Test de saturation partielle des honoraires');
  await expect(answer).not.toContainText('très sollicité');
  // Tous les modèles saturés : message clair et bouton pour réessayer
  await page.locator('#q-input').fill('Test de saturation totale');
  await page.locator('#q-input').press('Enter');
  const fb = page.locator('.q-fallback').last();
  await expect(fb).toContainText('très sollicité');
  await expect(fb.getByRole('button', { name: 'Réessayer' })).toBeVisible();
});

test('la conversation est conservée quand on suit un lien proposé par Q, puis effaçable', async ({ page }) => {
  let answer = await askBubble(page, 'Combien coûte un traitement Invisalign ?');
  const chip = answer.locator('xpath=following-sibling::div[contains(@class,"q-actions")][1]').locator('.q-chip-page');
  await expect(chip).toHaveText('Voir : Honoraires');
  await chip.click();
  await expect(page).toHaveURL(/honoraires-tarifs/);
  // Bulle fermée sur la nouvelle page, avec un indicateur de conversation en cours
  await expect(page.locator('#q-panel')).toBeHidden();
  await expect(page.locator('.q-fab')).toHaveClass(/has-convo/);
  await page.locator('.q-fab').click();
  await expect(page.locator('.q-log .q-user')).toHaveText(['Combien coûte un traitement Invisalign ?']);
  // On continue : l'historique est toujours transmis
  await page.locator('#q-input').fill('Je voudrais un traitement discret');
  await page.locator('#q-input').press('Enter');
  await page.locator('.q-choices button').first().click();
  await expect(page.locator('.q-log .q-bot').last()).toContainText('contexte : 4 messages');
  // Nouvelle conversation : tout est effacé
  await page.getByRole('button', { name: 'Nouvelle conversation' }).click();
  await expect(page.locator('.q-log .q-user')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.q-fab')).not.toHaveClass(/has-convo/);
});

test('aucune balise technique ne s’affiche, même si le modèle les écrit mal', async ({ page }) => {
  const answer = await askBubble(page, 'Une réponse sur plusieurs sujets svp');
  await expect(answer).toContainText('dure 15 à 20 minutes');
  await expect(answer).toContainText('Elle coûte 23 €');
  await expect(answer).not.toContainText('[');
  await expect(answer).not.toContainText('OFFICIELLE');
});
