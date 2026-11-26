import { expect, test } from '@playwright/test';
import { ROUTE_TAPS, closeStats, openGame, slips, steps, stubPuzzle, stubWords, take } from './helpers';

test.beforeEach(async ({ page }) => {
  await stubPuzzle(page);
  await stubWords(page);
});

test('shows how to play on the first visit only', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('dialog', { name: 'How to play' })).toBeVisible();
  await page.getByRole('button', { name: 'Start playing' }).click();
  await page.reload();
  await expect(page.getByRole('dialog', { name: 'How to play' })).toBeHidden();
});

test('shrinks a word down to A for three stars @mobile', async ({ page }) => {
  await openGame(page);
  await expect(page.getByText('No. 1')).toBeVisible();
  for (const i of ROUTE_TAPS) await take(page, i);

  await expect(page.getByRole('heading', { name: 'Nicely shrunk' })).toBeVisible();
  await expect(page.getByRole('img', { name: '3 of 3 stars' })).toBeVisible();
  await closeStats(page);
  await expect(page.getByRole('list', { name: 'Your path' }).getByRole('listitem')).toHaveCount(7);
  await expect(page.getByText(/Next word in/)).toBeVisible();
});

test('a tile that leaves a non-word is a slip', async ({ page }) => {
  await openGame(page);
  await take(page, 3); // planets -> plaets
  await expect(page.getByRole('status').filter({ hasText: '“plaets” isn’t a word.' })).toBeVisible();
  await expect(slips(page)).toHaveText('1');
  await expect(steps(page)).toHaveText('0');
});

test('the big dictionary accepts a word the bundled list lacks', async ({ page }) => {
  await openGame(page);
  await take(page, 0); // planets -> lanets, only in the big dictionary
  await expect(steps(page)).toHaveText('1');
  await expect(slips(page)).toHaveText('0');
  await expect(page.getByRole('group', { name: 'Current word: lanets' })).toBeVisible();
});

test('undo and hints cost a slip', async ({ page }) => {
  await openGame(page);
  await take(page, 6);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(steps(page)).toHaveText('0');
  await expect(slips(page)).toHaveText('1');

  await page.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(slips(page)).toHaveText('2');
  await expect(page.getByRole('button', { name: /\(hint\)/ })).toBeVisible();
  // Asking again for the same word is free.
  await page.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(slips(page)).toHaveText('2');
});

test('progress survives a reload, and a finished day stays finished', async ({ page }) => {
  await openGame(page);
  await take(page, 6);
  await page.reload();
  await expect(steps(page)).toHaveText('1');
  for (const i of ROUTE_TAPS.slice(1)) await take(page, i);
  await closeStats(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Nicely shrunk' })).toBeVisible();
  await expect(page.getByRole('group', { name: /Current word/ })).toBeHidden();
});

test('giving up shows a route and breaks nothing', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Give up' }).click();
  await page.getByRole('dialog', { name: 'Give up?' }).getByRole('button', { name: 'Give up' }).click();
  await expect(page.getByRole('heading', { name: 'Gave up' })).toBeVisible();
  await closeStats(page);
  await page.getByRole('button', { name: 'Routes' }).click();
  await expect(page.getByRole('list', { name: 'One way down' }).getByRole('listitem')).toHaveCount(7);
});

test('stats count the finish and the share text has no spoilers', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openGame(page);
  for (const i of ROUTE_TAPS) await take(page, i);
  const stats = page.getByRole('dialog', { name: 'Statistics' });
  await expect(stats.locator('.dial', { hasText: 'Played' }).locator('b')).toHaveText('1');
  await expect(stats.locator('.dial').filter({ has: page.getByText('Streak', { exact: true }) }).locator('b')).toHaveText('1');
  await closeStats(page);

  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.getByRole('button', { name: 'Share' }).click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('Shrink Down #1 PLANETS');
  expect(text).toContain('🟩🟩🟩🟩🟩🟩 ★★★');
  expect(text).not.toMatch(/PLANE\b/);
});
