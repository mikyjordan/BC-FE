import { expect, test } from '@playwright/test';
import { API_URL, login, registerNewUser, SUPERADMIN, uid } from './helpers';

const italianDay = (days = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date(Date.now() + days * 86_400_000));

test('l’admin vede chi ha acquistato un film e cosa ha acquistato un utente', async ({ page, browser, request }) => {
  const { accessToken } = await (await request.post(`${API_URL}/api/v1/auth/login`, { data: SUPERADMIN })).json();
  const headers = { Authorization: `Bearer ${accessToken}`, 'X-Requested-With': 'e2e' };
  const title = `E2E Acquirenti ${uid()}`;
  const movie = await (await request.post(`${API_URL}/api/v1/admin/movies`, { headers, data: { title, genres: ['Dramma'] } })).json();
  await request.put(`${API_URL}/api/v1/admin/movies/${movie.id}/rules`, {
    headers,
    data: { italianReleaseDate: italianDay(10), priceBc: 120_000, autoRedeemAt: null, showOnHomepage: true, showInLeaderboards: true },
  });
  await request.post(`${API_URL}/api/v1/admin/movies/${movie.id}/publish`, { headers });

  const { username } = await registerNewUser(page);
  await page.goto(`/app/film/${movie.id}`);
  await page.getByRole('button', { name: 'Acquista' }).click();
  await page.getByRole('button', { name: /Conferma 120\.000 B/ }).click();
  await expect(page.getByTestId('holding-status').first()).toBeVisible();

  const admin = await browser.newPage();
  await login(admin, SUPERADMIN.email, SUPERADMIN.password);
  await admin.goto(`/admin/contenuti/movies/${movie.id}`);
  await admin.getByTestId('tab-movimenti').click();
  const holders = admin.getByTestId('content-holders');
  await expect(holders.getByRole('button', { name: 'Acquistati (1)' })).toBeVisible();
  const row = holders.getByTestId('holder-row').filter({ hasText: username });
  await expect(row).toHaveAttribute('data-status', 'OPEN');
  await expect(row).toContainText('120.000 B');
  // elenco di tutti i movimenti del film
  await holders.getByTestId('movements-ledger-tab').click();
  const mov = holders.getByTestId('movement-row').filter({ hasText: username });
  await expect(mov).toHaveAttribute('data-type', 'MOVIE_PURCHASE');
  await expect(mov).toContainText(`Acquisto film — ${title}`);

  await admin.goto('/admin/utenti');
  await admin.getByLabel('Cerca utenti').fill(username);
  await admin.getByLabel('Cerca utenti').press('Enter');
  await admin.getByRole('button', { name: username, exact: true }).click();
  const dialog = admin.getByRole('dialog');
  await expect(dialog.getByRole('link', { name: title })).toBeVisible();
  await expect(dialog.getByTestId('holder-row').first()).toContainText('Acquistato');
  await dialog.getByTestId('movements-ledger-tab').click();
  await expect(dialog.getByTestId('movement-row').filter({ hasText: title })).toHaveAttribute('data-type', 'MOVIE_PURCHASE');
});
