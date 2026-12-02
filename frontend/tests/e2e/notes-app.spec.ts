import { expect, test } from '@playwright/test';

test('connexion : les champs se vident après trente secondes', async ({ page }) => {
  await page.goto('/connexion');
  const formulaire = page.getByRole('form', { name: 'Connexion' });
  await formulaire.getByLabel('Adresse e-mail').fill('camille@example.fr');
  await formulaire.getByLabel('Mot de passe', { exact: true }).fill('motdepasse123');
  await expect(formulaire.getByLabel('Adresse e-mail')).toBeEmpty({ timeout: 33000 });
  await expect(formulaire.getByLabel('Mot de passe', { exact: true })).toBeEmpty();
});

test('connexion : accès à la page de création sur mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/connexion');
  await expect(page.getByRole('form', { name: 'Créer un compte' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Créer un compte', exact: true }).click();
  await expect(page).toHaveURL(/\/inscription$/);
  await expect(page.getByRole('form', { name: 'Créer un compte' })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Connexion' })).toHaveCount(0);
  await expect(page.getByText('espace fictif', { exact: false })).toHaveCount(0);
});

test('notes : création, édition, export, archive, corbeille et profil', async ({ page }) => {
  const suffixe = Date.now();
  const email = `e2e-${suffixe}@notes.local`;
  const categorie = `Campagnes ${suffixe}`;
  const titre = `Brief culinaire ${suffixe}`;
  const contenu = '## Objectif\n- [ ] Préparer la campagne\n- [x] Valider le brief';

  await page.goto('/inscription');
  const inscription = page.getByRole('form', { name: 'Créer un compte' });
  await inscription.getByLabel('Prénom').fill('Camille');
  await inscription.getByLabel('Nom', { exact: true }).fill('Test');
  await inscription.getByLabel('Adresse e-mail').fill(email);
  await inscription.getByLabel('Mot de passe', { exact: true }).fill('password123');
  await inscription.getByRole('button', { name: 'Créer mon espace' }).click();
  await expect(page.getByRole('heading', { name: 'Bonjour, Camille' })).toBeVisible();

  await page.getByRole('link', { name: 'Toutes les notes' }).click();
  const boutonExport = page.getByRole('button', { name: 'Exporter', exact: true });
  await boutonExport.click();
  const dialogueVide = page.getByRole('dialog', { name: 'Exporter mes notes' });
  await expect(dialogueVide.getByRole('heading', { name: 'Aucune note à exporter' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialogueVide).toBeHidden();
  await expect(boutonExport).toBeFocused();

  await page.getByRole('link', { name: 'Catégories' }).click();
  await page.getByPlaceholder('Nom de la catégorie').fill(categorie);
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  await expect(page.getByText(categorie).first()).toBeVisible();

  await page.getByRole('button', { name: 'Nouvelle note' }).first().click();
  await page.getByPlaceholder('Titre de la note').fill(titre);
  await page.getByPlaceholder('Contenu', { exact: true }).fill(contenu);
  await page.getByLabel('Catégorie (facultative)').selectOption({ label: categorie });
  await page.getByPlaceholder('Ajouter un tag').fill('campagne');
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  await page.getByLabel('Pièces jointes (5 Mo max)').setInputFiles('tests/fixtures/piece-jointe.txt');
  await page.getByRole('button', { name: 'Enregistrer' }).first().click();
  await expect(page.getByRole('heading', { name: 'Modifier la note' })).toBeVisible();
  await expect(page.getByPlaceholder('Titre de la note')).toHaveValue(titre);
  await expect(page.getByText('piece-jointe.txt')).toBeVisible();

  await page.getByPlaceholder('Contenu', { exact: true }).fill(`${contenu}\nBudget indicatif : 450 €.`);
  await page.getByRole('button', { name: 'Enregistrer' }).first().click();
  await page.reload();
  await expect(page.getByPlaceholder('Contenu', { exact: true })).toHaveValue(/Budget indicatif : 450 €\./);

  await page.getByRole('button', { name: 'Retour' }).click();
  const carte = page.getByRole('article').filter({ hasText: titre });
  await expect(carte).toBeVisible();
  await expect(carte.getByText('1/2 tâches terminées')).toBeVisible();

  await page.getByRole('button', { name: 'Exporter', exact: true }).click();
  const exportDialog = page.getByRole('dialog', { name: 'Exporter mes notes' });
  await expect(exportDialog).toBeVisible();
  await expect(exportDialog.getByText('1 note à exporter')).toBeVisible();
  const telechargementPdf = page.waitForEvent('download');
  await exportDialog.getByRole('button', { name: 'Télécharger le PDF' }).click();
  expect((await telechargementPdf).suggestedFilename()).toMatch(/^notes-app-export-\d{4}-\d{2}-\d{2}\.pdf$/);
  await expect(exportDialog.getByText(/Fichier téléchargé/)).toBeVisible();
  await exportDialog.getByRole('radio', { name: /Markdown/ }).check();
  const telechargementMarkdown = page.waitForEvent('download');
  await exportDialog.getByRole('button', { name: 'Télécharger le Markdown' }).click();
  expect((await telechargementMarkdown).suggestedFilename()).toMatch(/\.md$/);
  await exportDialog.getByRole('radio', { name: /JSON/ }).check();
  const telechargementJson = page.waitForEvent('download');
  await exportDialog.getByRole('button', { name: 'Télécharger le JSON' }).click();
  expect((await telechargementJson).suggestedFilename()).toMatch(/\.json$/);
  await exportDialog.getByRole('button', { name: 'Fermer', exact: true }).click();

  await carte.getByRole('button', { name: `Plus d’actions pour ${titre}` }).click();
  await carte.getByRole('button', { name: 'Archiver', exact: true }).click();
  await page.getByRole('link', { name: 'Archives' }).click();
  const archive = page.getByRole('article').filter({ hasText: titre });
  await expect(archive).toBeVisible();
  await archive.getByRole('button', { name: `Plus d’actions pour ${titre}` }).click();
  await archive.getByRole('button', { name: 'Désarchiver' }).click();

  await page.getByRole('link', { name: 'Toutes les notes' }).click();
  const active = page.getByRole('article').filter({ hasText: titre });
  await active.getByRole('button', { name: `Plus d’actions pour ${titre}` }).click();
  await active.getByRole('button', { name: 'Mettre à la corbeille' }).click();
  await page.getByRole('link', { name: 'Corbeille' }).click();
  const supprimee = page.getByRole('article').filter({ hasText: titre });
  await expect(supprimee).toBeVisible();
  await supprimee.getByRole('button', { name: 'Restaurer' }).click();
  await expect(supprimee).toBeHidden();

  await page.getByRole('link', { name: 'Profil' }).click();
  await page.getByText('Présentation professionnelle').click();
  await page.getByLabel('Profession ou activité').fill('Consultante marketing culinaire');
  await page.getByLabel('Accroche').fill('Des campagnes utiles pour les métiers de bouche.');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Consultante marketing culinaire')).toBeVisible();
  await expect(page.getByLabel('CIN')).toHaveCount(0);
});
