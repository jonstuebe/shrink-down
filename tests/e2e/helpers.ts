import type { Page } from '@playwright/test';

/** A Puzzle the tests control, so the suite doesn't depend on today's date. */
export const TEST_PUZZLE = {
  id: 1,
  start: 'planets',
  route: ['planets', 'planet', 'plane', 'plan', 'pan', 'an', 'a'],
};

/** Letter positions to take out, in order, to walk TEST_PUZZLE's route. */
export const ROUTE_TAPS = [6, 5, 4, 1, 0, 1];

/** Serves the test Puzzle for any date, so the game is the same every run. */
export async function stubPuzzle(page: Page, number = 1, puzzle = TEST_PUZZLE): Promise<void> {
  await page.route('**/api/puzzle/*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ number, puzzle }) }),
  );
}

/** Stands in for the big dictionary: "lanets" is in it, nothing else unknown is. */
export async function stubWords(page: Page): Promise<void> {
  await page.route('**/api/words/*', (route) => {
    const word = new URL(route.request().url()).pathname.split('/').pop()!;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ word, valid: word === 'lanets' }) });
  });
}

/** Opens the game past the first-run help sheet. */
export async function openGame(page: Page): Promise<void> {
  await page.goto('/');
  const start = page.getByRole('button', { name: 'Start playing' });
  if (await start.isVisible()) await start.click();
  await page.getByRole('group', { name: /Current word/ }).waitFor();
}

/** Takes out the letter at `index` of the current word. */
export async function take(page: Page, index: number): Promise<void> {
  const rack = page.getByRole('group', { name: /Current word/ });
  const before = await rack.getAttribute('aria-label');
  await rack.getByRole('button').nth(index).click();
  // Wait for the move to land: the word changes, or a slip message shows.
  await page.waitForFunction(
    (prev) => document.querySelector('[aria-label^="Current word"]')?.getAttribute('aria-label') !== prev || !!document.querySelector('.slip.bad'),
    before,
  );
}

export const slips = (page: Page) => page.locator('.dial', { hasText: 'Slips' }).locator('b');
export const steps = (page: Page) => page.locator('.dial', { hasText: 'Steps' }).locator('b');

/** Dismisses the stats sheet that slides up after the finish. */
export async function closeStats(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Statistics' });
  await dialog.waitFor();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await dialog.waitFor({ state: 'hidden' });
}
