import { expect, test as base, type Page } from '@playwright/test';

/** Every test also checks that nothing is logged as an error and nothing is asked of another site. */
const test = base.extend<{ clean: void }>({
  clean: [
    async ({ context, baseURL }, use) => {
      const problems: string[] = [];
      const origin = new URL(baseURL!).origin;
      context.on('console', (message) => {
        if (message.type() === 'error') problems.push(`console: ${message.text()}`);
      });
      context.on('weberror', (error) => problems.push(`error: ${error.error().message}`));
      context.on('request', (request) => {
        const url = request.url();
        if (!url.startsWith(`${origin}/`) && !url.startsWith('data:')) problems.push(`request: ${url}`);
      });
      await use();
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const tiles = (page: Page) => page.locator('main [data-tile]');
const harbours = (page: Page) => page.locator('main [data-harbour]');
/** The saved map in link form. */
const savedBoard = (page: Page) =>
  page.evaluate(() => (JSON.parse(localStorage.getItem('startan')!) as { state: { board: string } }).state.board);
const narrow = (page: Page) => page.viewportSize()!.width < 1024;

/** On narrow screens the settings live in a drawer. */
async function openSettings(page: Page) {
  if (narrow(page)) await button(page, 'Settings').click();
}
async function closeSettings(page: Page) {
  if (!narrow(page)) return;
  await button(page, 'Close').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('first visit shows a map for 5 players with Seafarers', async ({ page }) => {
  await expect(tiles(page)).toHaveCount(60);
  await expect(harbours(page)).toHaveCount(11);
  await openSettings(page);
  await expect(page.getByRole('radiogroup', { name: 'Players' }).getByRole('radio', { name: '5' })).toBeChecked();
  await expect(page.getByRole('switch', { name: 'Seafarers' })).toBeChecked();
});

test('a reload keeps the map', async ({ page }) => {
  const first = await savedBoard(page);
  await page.reload();
  await expect(tiles(page)).toHaveCount(60);
  expect(await savedBoard(page)).toBe(first);
});

test('each choice of players and map kind has the right number of tiles and harbours', async ({ page }) => {
  const kinds = { mainland: /Main island/, islands: /Several islands/, random: /Completely random/ };
  // [tiles, harbours] for: no Seafarers, mainland, islands, random.
  const expected = {
    3: [[19, 9], [46, 9], [32, 8], [39, 9]],
    4: [[19, 9], [46, 9], [39, 10], [46, 10]],
    5: [[30, 11], [60, 11], [53, 10], [53, 10]],
    6: [[30, 11], [60, 11], [60, 11], [60, 10]],
  } as const;
  await openSettings(page);
  const seafarers = page.getByRole('switch', { name: 'Seafarers' });
  const check = async ([tileCount, harbourCount]: readonly [number, number]) => {
    await expect(tiles(page)).toHaveCount(tileCount);
    await expect(harbours(page)).toHaveCount(harbourCount);
  };
  for (const players of [3, 4, 5, 6] as const) {
    await page.getByRole('radiogroup', { name: 'Players' }).getByRole('radio', { name: String(players) }).click();
    await seafarers.setChecked(false);
    await check(expected[players][0]);
    await seafarers.setChecked(true);
    for (const [index, name] of Object.values(kinds).entries()) {
      await page.getByRole('radio', { name }).click();
      await check(expected[players][index + 1]!);
      if (players >= 5 && index < 2) {
        const large = page.getByRole('switch', { name: 'Large map' });
        await large.setChecked(true);
        await check([67, 11]);
        await large.setChecked(false);
      }
    }
  }
});

test('New map changes the board and Previous map brings the old one back', async ({ page }) => {
  const first = await savedBoard(page);
  await button(page, 'New map').click();
  await expect.poll(() => savedBoard(page)).not.toBe(first);
  await button(page, 'Previous map').click();
  await expect.poll(() => savedBoard(page)).toBe(first);
});

test('Turn board goes around the table in four taps', async ({ page }) => {
  const svg = page.locator('main svg[data-turn]');
  const start = await svg.getAttribute('data-turn');
  for (const quarter of [1, 2, 3, 4]) {
    await button(page, 'Turn board').click();
    await expect(svg).toHaveAttribute('data-turn', String((Number(start) + quarter * 90) % 360));
  }
});

test('swap two tiles, share, and open the link elsewhere', async ({ page, browser, contextOptions, viewport, hasTouch, isMobile }) => {
  if (!hasTouch) await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const before = await savedBoard(page);
  const terrain = [...before.split('.')[3]!];
  const land = terrain.filter((letter) => letter !== 'x');
  const other = land.findIndex((letter) => letter !== land[0]);

  await button(page, 'Swap tiles').click();
  await expect(page.getByText('Tap two tiles to swap them.')).toBeVisible();
  const cells = page.locator('main svg [role="button"]');
  await cells.nth(0).click();
  await expect(cells.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await cells.nth(other).click();
  await expect.poll(() => savedBoard(page)).not.toBe(before);
  const swapped = await savedBoard(page);
  await page.keyboard.press('Escape');
  await expect(cells).toHaveCount(0);

  if (hasTouch) {
    await page.evaluate(() => {
      navigator.share = async (data) => {
        document.body.dataset.shared = data?.url;
      };
    });
  }
  await button(page, 'Share').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('img', { name: /QR code/ })).toBeVisible();
  const link = await dialog.getByRole('textbox').inputValue();
  expect(link).toContain('/startan/#v2.');
  if (hasTouch) {
    await button(page, 'Send link').click();
    await expect(page.locator('body')).toHaveAttribute('data-shared', link);
  } else {
    await button(page, 'Copy link').click();
    await expect(dialog.getByText('Link copied')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  }

  const context = await browser.newContext({ ...contextOptions, viewport, hasTouch, isMobile, locale: 'en-GB' });
  const second = await context.newPage();
  const problems: string[] = [];
  second.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  await second.goto(link);
  await expect(tiles(second)).toHaveCount(60);
  expect(await savedBoard(second)).toBe(swapped);
  expect(new URL(second.url()).hash).toBe('');
  await second.reload();
  expect(await savedBoard(second)).toBe(swapped);
  expect(problems).toEqual([]);
  await context.close();
});

test('a link pasted into the open app is read, and a broken one says so', async ({ page }) => {
  const first = await savedBoard(page);
  await button(page, 'New map').click();
  await expect.poll(() => savedBoard(page)).not.toBe(first);
  await page.goto(`./${first}`);
  await expect.poll(() => savedBoard(page)).toBe(first);
  expect(new URL(page.url()).hash).toBe('');

  await page.goto('./#v2.nonsense');
  await expect(page.getByRole('alert')).toContainText('does not show a valid map');
  expect(new URL(page.url()).hash).toBe('');
  expect(await savedBoard(page)).toBe(first);
});

test('a broken link on the first load shows the message and a normal map', async ({ context }) => {
  const page = await context.newPage();
  await page.goto('./#v2.broken');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(tiles(page)).toHaveCount(60);
  await button(page, 'New map').click();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a shared base map sets the matching settings', async ({ page }) => {
  await openSettings(page);
  await page.getByRole('switch', { name: 'Seafarers' }).setChecked(false);
  await expect(tiles(page)).toHaveCount(30);
  await expect.poll(async () => (await savedBoard(page)).split('.')[1]).toBe('base56');
  const base = await savedBoard(page);
  await page.getByRole('switch', { name: 'Seafarers' }).setChecked(true);
  await expect(tiles(page)).toHaveCount(60);
  await closeSettings(page);

  await page.goto(`./${base}`);
  await expect.poll(() => savedBoard(page)).toBe(base);
  await expect(harbours(page)).toHaveCount(11);
  await openSettings(page);
  await expect(page.getByRole('switch', { name: 'Seafarers' })).not.toBeChecked();
});

test('build view: go through all steps, tick a row, reload', async ({ page }) => {
  await button(page, 'Build it').click();
  const view = page.getByRole('dialog');
  const step = (name: string) => view.getByRole('navigation').getByRole('button', { name });
  await expect(step('Frame')).toHaveAttribute('aria-current', 'step');
  for (const name of ['Tiles', 'Numbers', 'Harbours']) {
    await button(page, 'Next').click();
    await expect(step(name)).toHaveAttribute('aria-current', 'step');
    await expect(view.getByTestId('total')).toBeVisible();
  }
  await step('Tiles').click();
  await view.getByRole('checkbox', { name: /Wood/ }).check();

  await page.reload();
  await button(page, 'Build it').click();
  await step('Tiles').click();
  await expect(view.getByRole('checkbox', { name: /Wood/ })).toBeChecked();
});

test('installable and usable offline', async ({ page, context }) => {
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!;
    const data = (await (await fetch(link.href)).json()) as { icons: { src: string }[] };
    const icons = await Promise.all(data.icons.map((icon) => fetch(new URL(icon.src, link.href)).then((r) => r.ok)));
    const registration = await navigator.serviceWorker.ready;
    return { icons, scope: new URL(registration.scope).pathname };
  });
  expect(manifest).toEqual({ icons: [true, true, true], scope: '/startan/' });

  await context.setOffline(true);
  await page.reload();
  await expect(tiles(page)).toHaveCount(60);
  const fonts = await page.evaluate(async () => {
    const loaded = await Promise.all(['Kreon Variable', 'Figtree Variable'].map((name) => document.fonts.load(`16px "${name}"`)));
    return loaded.map((faces) => faces.length > 0);
  });
  expect(fonts).toEqual([true, true]);
});

test('the map opens on the whole screen, turns there and closes again', async ({ page }) => {
  await button(page, 'Full-screen map').click();
  const full = page.getByRole('dialog');
  const svg = full.locator('svg[data-turn]');
  const viewport = page.viewportSize()!;
  expect((await svg.boundingBox())!.width).toBeGreaterThan(viewport.width * 0.95);
  const before = await svg.getAttribute('data-turn');
  await full.getByRole('button', { name: 'Turn board' }).click();
  await expect(svg).not.toHaveAttribute('data-turn', before!);
  await page.keyboard.press('Escape');
  await expect(full).toBeHidden();
});
