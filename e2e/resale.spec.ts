import { expect, test, type APIRequestContext } from '@playwright/test';
import { API_URL, registerNewUser, SUPERADMIN, uid } from './helpers';

const italianDay = (days = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date(Date.now() + days * 86_400_000));

async function adminHeaders(request: APIRequestContext) {
  const { accessToken } = await (await request.post(`${API_URL}/api/v1/auth/login`, { data: SUPERADMIN })).json();
  return { Authorization: `Bearer ${accessToken}`, 'X-Requested-With': 'e2e' };
}

test('l’utente rivende un film prima dell’uscita: riceve il prezzo meno la tassa e può ricomprarlo', async ({ page, request }) => {
  const headers = await adminHeaders(request);
  expect((await request.put(`${API_URL}/api/v1/admin/settings/economy`, { headers, data: { resaleFeePercent: 10 } })).ok()).toBeTruthy();
  const title = `E2E Rivendita ${uid()}`;
  const movie = await (await request.post(`${API_URL}/api/v1/admin/movies`, { headers, data: { title, genres: ['Dramma'] } })).json();
  expect(
    (await request.put(`${API_URL}/api/v1/admin/movies/${movie.id}/rules`, {
      headers,
      data: { italianReleaseDate: italianDay(10), priceBc: 200_000, autoRedeemAt: null, showOnHomepage: true, showInLeaderboards: true },
    })).ok(),
  ).toBeTruthy();
  expect((await request.post(`${API_URL}/api/v1/admin/movies/${movie.id}/publish`, { headers })).ok()).toBeTruthy();

  await registerNewUser(page);
  await page.goto(`/app/film/${movie.id}`);
  await page.getByRole('button', { name: 'Acquista' }).click();
  await page.getByRole('button', { name: /Conferma 200\.000 B/ }).click();
  await expect(page.getByTestId('holding-status').first()).toHaveAttribute('data-phase', 'ACQUISTATO');

  // Rivendi: conferma con il calcolo esatto
  await page.getByTestId('resale-open').click();
  const confirm = page.getByTestId('resale-confirm');
  await expect(confirm).toContainText('Tassa di rivendita (10%)');
  await expect(confirm).toContainText('180.000 B');
  await page.getByRole('button', { name: /Rivendi per 180\.000 B/ }).last().click();
  await expect(page.getByTestId('resale-done')).toContainText('ti sono tornati 180.000 B');

  // Il film torna acquistabile (senza ricaricare la pagina); nel portafoglio è "Rivenduto"; nei movimenti rivendita e tassa
  await expect(page.getByRole('button', { name: 'Acquista' })).toBeVisible();
  // riacquisto al prezzo pieno
  await page.getByRole('button', { name: 'Acquista' }).click();
  await page.getByRole('button', { name: /Conferma 200\.000 B/ }).click();
  await expect(page.getByTestId('holding-status').first()).toHaveAttribute('data-phase', 'ACQUISTATO');
  await page.goto('/app/portafoglio');
  await expect(page.getByText('780.000 B').first()).toBeVisible();
  await page.getByRole('button', { name: 'Rivenduti' }).click();
  await expect(page.getByRole('article', { name: `Film ${title}` }).getByTestId('holding-status')).toHaveAttribute('data-phase', 'RIVENDUTO');
  await page.goto('/app/movimenti');
  await expect(page.getByText(`Rivendita film — ${title}`)).toBeVisible();
  await expect(page.getByText(`Tassa di rivendita (10%) — ${title}`)).toBeVisible();
});
