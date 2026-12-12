import { expect, test } from '@playwright/test';

const root = process.env.LIBRARYHUB_TEST_APP_URL ?? 'http://localhost:3000';
const target = new URL(root);
if (target.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(target.hostname) || !['3000', '3100'].includes(target.port)) {
  throw new Error('Playwright must target the isolated loopback LibraryHub app.');
}

test('desktop circulation and mobile navigation', async ({ page }) => {
  const email = process.env.LIBRARYHUB_DEMO_EMAIL;
  const password = process.env.LIBRARYHUB_DEMO_PASSWORD;
  if (!email || !password || process.env.LIBRARYHUB_LOCAL_DB_TEST !== '1') {
    throw new Error('Set local demo credentials and LIBRARYHUB_LOCAL_DB_TEST=1 before browser tests.');
  }
  const token = process.env.LIBRARYHUB_E2E_TAG;
  if (!token) throw new Error('Use npm run test:e2e to isolate fixtures.');
  const member = 'UI Member ' + token;
  const title = 'UI Book ' + token;
  await page.goto('/books');
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

  await page.getByRole('link', { name: 'Add book' }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Accession code').fill('UI-' + token);
  await dialog.getByLabel('Publication year').fill('2020');
  await dialog.getByLabel('Title', { exact: true }).fill(title);
  await dialog.getByLabel('Author').fill('Fictional Writer');
  const bookResponse = page.waitForResponse(response => response.url().endsWith('/api/v1/books') && response.request().method() === 'POST');
  await dialog.getByRole('button', { name: 'Save book' }).click();
  const { data: { id: bookId } } = await (await bookResponse).json();
  await expect(dialog).toHaveCount(0);
  await page.getByLabel('Title or author').fill(token);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const book = page.getByRole('row').filter({ hasText: title });
  await expect(book).toHaveCount(1);
  await book.getByRole('button', { name: 'Edit' }).click();
  await dialog.getByLabel('Description').fill('Saved from the editing form.');
  await dialog.getByRole('button', { name: 'Save book' }).click();
  await expect(dialog).toHaveCount(0);

  await page.getByRole('navigation').getByRole('link', { name: 'Borrowers' }).click();
  await page.getByRole('button', { name: 'Add borrower' }).click();
  await dialog.getByLabel('Member code').fill('UI-' + token);
  await dialog.getByLabel('Full name').fill(member);
  const memberResponse = page.waitForResponse(response => response.url().endsWith('/api/v1/borrowers') && response.request().method() === 'POST');
  await dialog.getByRole('button', { name: 'Save borrower' }).click();
  const { data: { id: borrowerId } } = await (await memberResponse).json();
  await expect(dialog).toHaveCount(0);

  await page.getByRole('navigation').getByRole('link', { name: 'Books' }).click();
  await page.getByLabel('Title or author').fill(token);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await book.getByRole('button', { name: 'Lend' }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Search borrowers').fill(token);
  await expect(dialog.getByRole('option', { name: new RegExp(member) })).toHaveCount(1);
  await dialog.getByLabel('Borrower', { exact: true }).selectOption({ label: member + ' · UI-' + token });
  await dialog.getByRole('button', { name: 'Lend book' }).click();
  await expect(book.getByText('borrowed', { exact: true })).toBeVisible();
  await expect(book.getByRole('button', { name: 'Lend' })).toHaveCount(0);
  const conflict = await page.request.post('/api/v1/loans', { headers: { Origin: target.origin }, data: { bookId, borrowerId } });
  expect(conflict.status()).toBe(409);

  await page.getByRole('navigation').getByRole('link', { name: 'Loans' }).click();
  await page.getByLabel('Book or borrower').fill(token);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const loan = page.getByRole('row').filter({ hasText: title });
  await expect(loan.getByText(member)).toBeVisible();
  await loan.getByRole('button', { name: 'Return', exact: true }).click();
  await dialog.getByRole('button', { name: 'Confirm return' }).click();
  await expect(loan).toHaveCount(0);
  await page.getByRole('button', { name: /^returned$/i }).click();
  await expect(loan.getByText('returned', { exact: true })).toBeVisible();

  await page.getByRole('navigation').getByRole('link', { name: 'Books' }).click();
  await page.getByLabel('Title or author').fill(token);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await book.getByRole('button', { name: 'Delete' }).click();
  await dialog.getByRole('button', { name: 'Delete book' }).click();
  await expect(page.getByRole('status')).toContainText('Book archived');

  await page.getByRole('button', { name: 'Add book' }).click();
  await dialog.getByLabel('Accession code').fill('UI-' + token + '-UNUSED');
  await dialog.getByLabel('Publication year').fill('2020');
  await dialog.getByLabel('Title', { exact: true }).fill(title + ' unused copy');
  await dialog.getByLabel('Author').fill('Fictional Writer');
  await dialog.getByRole('button', { name: 'Save book' }).click();
  const unused = page.getByRole('row').filter({ hasText: title + ' unused copy' });
  await unused.getByRole('button', { name: 'Delete' }).click();
  await dialog.getByRole('button', { name: 'Delete book' }).click();
  await expect(page.getByRole('status')).toContainText('Book deleted.');

  await page.setViewportSize({ width: 360, height: 780 });
  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  const dimensions = await page.evaluate(() => ({ pageWidth: document.documentElement.scrollWidth, screenWidth: window.innerWidth }));
  expect(dimensions.pageWidth).toBeLessThanOrEqual(dimensions.screenWidth);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible();
});
