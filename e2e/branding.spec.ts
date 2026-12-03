import { fileURLToPath } from 'node:url';
import { expect, test, type APIRequestContext } from '@playwright/test';
import { API_URL, login, SUPERADMIN } from './helpers';

const fixture = (name: string) => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

async function cleanup(request: APIRequestContext) {
  const res = await request.post(`${API_URL}/api/v1/auth/login`, { data: SUPERADMIN });
  const headers = { Authorization: `Bearer ${(await res.json()).accessToken}` };
  for (const slot of ['logo', 'logoCompact', 'coin', 'favicon', 'appIcon']) await request.delete(`${API_URL}/api/v1/admin/settings/branding/images/${slot}`, { headers });
  await request.put(`${API_URL}/api/v1/admin/settings/branding/icons`, { headers, data: { icons: {} } });
}

test.describe.serial('Logo e icone', () => {
  test.beforeAll(async ({ request }) => cleanup(request));
  test.afterAll(async ({ request }) => cleanup(request));

  test('il Superadmin carica logo e icona dell’app dal computer e poi torna ai default', async ({ page, browser }) => {
    await login(page, SUPERADMIN.email, SUPERADMIN.password);
    await page.goto('/admin/impostazioni');
    const card = page.getByTestId('branding');

    await card.getByTestId('branding-file-logo').setInputFiles(fixture('logo.png'));
    const logo = card.getByTestId('branding-logo');
    await expect(logo.getByText('Immagine caricata')).toBeVisible();
    await expect(logo.getByText('Personalizzata')).toBeVisible();

    // un visitatore vede il nuovo logo nell'header
    const anon = await (await browser.newContext()).newPage();
    await anon.goto('/');
    await expect(anon.locator('header img[src*="/uploads/branding/"]').first()).toBeVisible();

    // icona dell'app: PNG quadrato di almeno 512 px; un'immagine non adatta viene rifiutata
    await card.getByTestId('branding-file-appIcon').setInputFiles(fixture('logo.png'));
    await expect(card.getByTestId('branding-appIcon').getByRole('alert')).toContainText('512');
    await card.getByTestId('branding-file-appIcon').setInputFiles(fixture('app-icon.png'));
    await expect(card.getByTestId('branding-appIcon').getByText('Immagine caricata')).toBeVisible();
    await expect.poll(() => page.locator('link[rel="apple-touch-icon"]').getAttribute('href')).toContain('/uploads/branding/');

    await logo.getByRole('button', { name: 'Ripristina default' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Ripristina default' }).click();
    await expect(logo.getByText('Default', { exact: true })).toBeVisible();
    await anon.reload();
    await expect(anon.locator('header img[src*="/uploads/branding/"]')).toHaveCount(0);
  });

  test('il Superadmin sostituisce un’icona scrivendone il nome', async ({ page, browser }) => {
    await login(page, SUPERADMIN.email, SUPERADMIN.password);
    await page.goto('/admin/impostazioni');
    await page.getByTestId('icons-open').click();
    const modal = page.getByTestId('icons-editor');

    await modal.getByTestId('icon-Trophy').fill('non-esiste');
    await expect(modal.getByText('Nessuna icona si chiama «NonEsiste»')).toBeVisible();
    await expect(modal.getByTestId('icons-save')).toBeDisabled();

    await modal.getByTestId('icon-Trophy').fill('piggy-bank');
    await expect(modal.getByTestId('icon-row-Trophy').locator('svg.lucide-piggy-bank')).toBeVisible();
    await modal.getByTestId('icons-save').click();
    await expect(modal.getByText('Icone salvate')).toBeVisible();
    await modal.getByTestId('icons-close').click();
    await expect(page.getByTestId('branding').getByText('1 icone sostituite')).toBeVisible();

    // la pagina iniziale usa l'icona Trophy: ora tutti vedono la nuova
    const anon = await (await browser.newContext()).newPage();
    await anon.goto('/');
    await expect(anon.getByTestId('landing-features').locator('svg.lucide-piggy-bank').first()).toBeVisible();
    await expect(anon.getByTestId('landing-features').locator('svg.lucide-trophy')).toHaveCount(0);
  });
});
