import { expect, test } from '@playwright/test';
import { login, SUPERADMIN } from './helpers';

test('Come funziona, Termini e Amministrazione si aprono nella parte destra dell’app', async ({ page }) => {
  await login(page, SUPERADMIN.email, SUPERADMIN.password);
  const sidebar = page.getByRole('complementary', { name: 'Navigazione principale' });

  await sidebar.getByRole('link', { name: 'Come funziona' }).click();
  await expect(page).toHaveURL(/\/app\/come-funziona$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Come funziona' })).toBeVisible();
  await expect(sidebar).toBeVisible();
  await expect(page.getByText('Torna all’app')).toHaveCount(0);
  await expect(page.getByText("Torna all'app")).toHaveCount(0);

  // i link del footer restano nell'app
  await page.locator('footer').getByRole('link', { name: 'Termini e condizioni' }).click();
  await expect(page).toHaveURL(/\/app\/termini$/);
  await expect(sidebar).toBeVisible();

  // l'indirizzo pubblico porta alla stessa pagina dentro l'app
  await page.goto('/come-funziona');
  await expect(page).toHaveURL(/\/app\/come-funziona$/);

  await sidebar.getByRole('link', { name: 'Amministrazione' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(sidebar).toBeVisible();
  await expect(sidebar.getByRole('link', { name: 'Amministrazione' })).toHaveClass(/active/);
  await page.getByRole('navigation', { name: 'Amministrazione' }).getByRole('link', { name: 'Impostazioni' }).click();
  await expect(page).toHaveURL(/\/admin\/impostazioni$/);
  await expect(sidebar).toBeVisible();
  await expect(page.getByText("Torna all'app")).toHaveCount(0);
});

test('chi non è entrato vede Come funziona come pagina pubblica', async ({ page }) => {
  await page.goto('/come-funziona');
  await expect(page).toHaveURL(/\/come-funziona$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Come funziona' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Accedi' })).toBeVisible();
});
