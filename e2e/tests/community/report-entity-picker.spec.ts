/**
 * Linking a civilian, vehicle or firearm to a report row (views/report-edit.ejs).
 *
 * The picker used to fetch one page of the community's records and filter it
 * in the browser, and it read the rows from a key the API never sends, so it
 * told members the community had no civilians at all. It now asks the server:
 * page 1 when it opens, the next page as the list scrolls, and ?q= for what is
 * typed, across every record in the community.
 *
 * The template and the lists are stubbed so each test controls exactly what
 * the server holds; the last test checks the real API's search.
 */
import { test, expect, Page, Route } from '@playwright/test';
import { TEST_COMMUNITY_ID } from '../../helpers/seed';
import { communityHash } from '../../helpers/test-urls';
import { createTestCivilian, deleteCivilianById, uniqueCivName } from '../../helpers/db';

type Kind = 'civilian' | 'vehicle' | 'firearm';
const PLURAL: Record<Kind, string> = { civilian: 'civilians', vehicle: 'vehicles', firearm: 'firearms' };
const SLUG = 'e2e-entity-link';
const TOTAL = 120;

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

/** A one-section template whose rows link to `kind`. */
function stubTemplate(page: Page, kind: Kind) {
  return page.route('**/api/v2/form-templates/community/**', (route) =>
    json(route, {
      data: [{
        _id: 'eeeeeeeeeeeeeeeeeeeeee01',
        slug: SLUG,
        name: 'E2E link report',
        sections: [{
          id: 'linked',
          title: 'Linked records',
          repeatable: true,
          bindEntity: kind,
          fields: [{ id: 'note', label: 'Note', type: 'text' }],
        }],
      }],
    }),
  );
}

/** The record the server returns at index i (newest first). Index 110 is "old". */
function record(kind: Kind, i: number) {
  const id = `ffffffffffffffffff${String(i).padStart(6, '0')}`;
  if (kind === 'civilian') {
    const first = i === 110 ? 'Zedediah' : `Person${i}`;
    return { _id: id, civilian: { firstName: first, lastName: 'Example', name: `${first} Example` } };
  }
  if (kind === 'vehicle') return { _id: id, vehicle: { plate: i === 110 ? 'ZED110' : `PLT${i}`, make: 'Ford', model: 'Crown' } };
  return { _id: id, firearm: { serialNumber: i === 110 ? 'ZED-110' : `SN-${i}`, name: 'Pistol' } };
}

type Seen = { page: number; limit: number; q: string | null };

/**
 * Serves TOTAL records for `kind`, newest first, honouring page/limit and a
 * "zed" search the way the API does. Records every request.
 */
async function stubList(page: Page, kind: Kind, opts: { fail?: boolean } = {}) {
  const seen: Seen[] = [];
  await page.route(`**/api/v2/community/*/${PLURAL[kind]}*`, (route) => {
    const url = new URL(route.request().url());
    const pageNo = Number(url.searchParams.get('page'));
    const limit = Number(url.searchParams.get('limit'));
    const q = url.searchParams.get('q');
    seen.push({ page: pageNo, limit, q });
    if (opts.fail) return json(route, { error: 'boom' }, 500);
    let all = Array.from({ length: TOTAL }, (_, i) => record(kind, i));
    if (q) all = all.filter((r) => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
    const rows = all.slice((pageNo - 1) * limit, pageNo * limit);
    return json(route, {
      [PLURAL[kind]]: rows,
      pagination: { currentPage: pageNo, totalCount: all.length, hasNextPage: pageNo * limit < all.length, limit },
    });
  });
  return seen;
}

async function openPicker(page: Page, kind: Kind) {
  await page.goto(`/reports/new?c=${communityHash()}&slug=${SLUG}`);
  const link = page.locator('.rp-row-link-btn').first();
  await expect(link).toBeVisible({ timeout: 15_000 });
  await link.click();
  await expect(page.locator('#rp-entity-cmd')).toHaveClass(/open/);
}

const rows = (page: Page) => page.locator('#rp-entity-results .rp-cmd-row');
const count = (page: Page) => page.locator('#rp-entity-count');

test.describe('Report entity picker searches the server', { tag: '@auth' }, () => {
  test('opens on the first page of the whole community and pages on scroll', async ({ page }) => {
    await stubTemplate(page, 'civilian');
    const seen = await stubList(page, 'civilian');
    await openPicker(page, 'civilian');

    await expect(rows(page)).toHaveCount(50);
    await expect(count(page)).toHaveText('50 of 120 civilians');
    expect(seen).toEqual([{ page: 1, limit: 50, q: null }]);

    await page.locator('#rp-entity-results').evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(rows(page)).toHaveCount(100);
    expect(seen[1]).toEqual({ page: 2, limit: 50, q: null });
  });

  test('finds an older civilian that is not on the first page, and links it', async ({ page }) => {
    await stubTemplate(page, 'civilian');
    const seen = await stubList(page, 'civilian');
    await openPicker(page, 'civilian');
    await expect(rows(page)).toHaveCount(50);

    await page.locator('#rp-entity-input').fill('zed');
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first()).toContainText('Zedediah Example');
    await expect(count(page)).toHaveText('1 of 1 civilians');
    expect(seen[seen.length - 1]).toEqual({ page: 1, limit: 50, q: 'zed' });

    await rows(page).first().click();
    await expect(page.locator('#rp-entity-cmd')).not.toHaveClass(/open/);
    await expect(page.locator('.rp-row-linked-chip').first()).toContainText('Zedediah Example');
  });

  for (const kind of ['vehicle', 'firearm'] as Kind[]) {
    test(`searches ${PLURAL[kind]} on the server too`, async ({ page }) => {
      await stubTemplate(page, kind);
      const seen = await stubList(page, kind);
      await openPicker(page, kind);
      await expect(rows(page)).toHaveCount(50);

      await page.locator('#rp-entity-input').fill('zed');
      await expect(rows(page)).toHaveCount(1);
      expect(seen[seen.length - 1]).toEqual({ page: 1, limit: 50, q: 'zed' });
    });
  }

  test('says nothing matches when the search finds nothing', async ({ page }) => {
    await stubTemplate(page, 'civilian');
    await stubList(page, 'civilian');
    await openPicker(page, 'civilian');
    await expect(rows(page)).toHaveCount(50);

    await page.locator('#rp-entity-input').fill('nobody-by-this-name');
    await expect(page.locator('#rp-entity-results')).toContainText('No civilians match "nobody-by-this-name"');
    await expect(count(page)).toHaveText('0 of 120 civilians');
  });

  test('a failed load is not reported as an empty community', async ({ page }) => {
    await stubTemplate(page, 'civilian');
    await stubList(page, 'civilian', { fail: true });
    await openPicker(page, 'civilian');

    await expect(page.locator('#rp-entity-results')).toContainText('Failed to load');
    await expect(page.locator('#rp-entity-results')).not.toContainText('No civilians');
  });
});

test.describe('Community lists: server search (API)', { tag: '@auth' }, () => {
  const API_URL = process.env.POLICE_CAD_API_URL || 'http://localhost:8081';
  let civId = '';
  let first = '';

  test.beforeEach(async () => {
    first = uniqueCivName('Picker');
    civId = await createTestCivilian({ firstName: first, lastName: 'Searchable' });
  });
  test.afterEach(async () => {
    await deleteCivilianById(civId);
  });

  test('?q= finds a civilian by name across the community', async ({ playwright }) => {
    const api = await playwright.request.newContext({ baseURL: API_URL, extraHTTPHeaders: { 'User-Agent': 'okhttp/4.9.0' } });
    const community = TEST_COMMUNITY_ID.toHexString();

    const hit = await api.get(`/api/v2/community/${community}/civilians?page=1&limit=50&q=${encodeURIComponent(first)}`);
    expect(hit.status()).toBe(200);
    const body = await hit.json();
    expect(body.civilians.map((c: { _id: string }) => c._id)).toEqual([civId]);
    expect(body.pagination.totalCount).toBe(1);

    const miss = await api.get(`/api/v2/community/${community}/civilians?page=1&limit=50&q=${encodeURIComponent(first + 'zzz')}`);
    expect((await miss.json()).pagination.totalCount).toBe(0);
    await api.dispose();
  });
});
