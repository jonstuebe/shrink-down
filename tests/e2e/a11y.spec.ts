import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ROUTE_TAPS, closeStats, openGame, stubPuzzle, take } from './helpers';

const scan = (page: Page) => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

test.beforeEach(async ({ page }) => stubPuzzle(page));

for (const theme of ['light', 'dark'] as const) {
  test(`the help sheet, the board and the finish are accessible in ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto('/');
    await page.waitForTimeout(400);
    expect((await scan(page)).violations).toEqual([]);

    await page.getByRole('button', { name: 'Start playing' }).click();
    await take(page, 6);
    await page.getByRole('button', { name: 'Hint', exact: true }).click();
    expect((await scan(page)).violations).toEqual([]);

    for (const i of ROUTE_TAPS.slice(1)) await take(page, i);
    await closeStats(page);
    expect((await scan(page)).violations).toEqual([]);
  });
}

test('statistics and settings are accessible', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Statistics' }).click();
  await page.waitForTimeout(400);
  expect((await scan(page)).violations).toEqual([]);

  await page.getByRole('dialog', { name: 'Statistics' }).getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.waitForTimeout(400);
  expect((await scan(page)).violations).toEqual([]);
});
