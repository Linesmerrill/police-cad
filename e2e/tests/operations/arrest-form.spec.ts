import { test, expect } from '../../fixtures/test-fixtures';
import type { Page, Route } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import {
  createTestCivilian,
  deleteArrestReportsByArresteeId,
  deleteCivilianById,
  getArrestReportsByArresteeId,
  uniqueCivName,
} from '../../helpers/db';

// The website's arrest form (public/js/cd-action-forms.js, opened from Person
// Search on the command dashboard). Arrests filed here used to store a blank
// officer badge: the form read dbUser.callSign, but ddConfig.dbUser is the
// whole user document, so the call sign lives at dbUser.user.callSign (where
// mobile and the classic dashboards already read it).

const JS_DIR = path.resolve(__dirname, '../../../public/js');
const ORIGIN = 'http://arrest-form.test';
const COMMUNITY_ID = 'cccccccccccccccccccccccc';

const PENAL_CODES = {
  currency: 'USD',
  categories: [
    {
      name: 'Traffic',
      violations: [{ name: 'Reckless Driving', fine: 250, jailTime: '30 seconds', explanation: '' }],
    },
  ],
};

/**
 * Serves a bare page that loads the form exactly as the dashboard does, with
 * the API mocked on the same origin. Returns the arrest-report bodies posted.
 */
async function openHarness(page: Page, opts: { accountCallSign: string; deptCallSign?: string }) {
  const posted: Array<Record<string, unknown>> = [];

  await page.route(`${ORIGIN}/**`, async (route: Route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/') {
      return route.fulfill({
        contentType: 'text/html',
        body:
          '<!doctype html><html><head><meta charset="utf-8"></head><body>' +
          '<script src="/js/jquery.min.js"></script>' +
          '<script src="/js/penal-code-info.js"></script>' +
          '<script src="/js/cd-action-forms.js"></script>' +
          '</body></html>',
      });
    }
    if (url.pathname.startsWith('/js/')) {
      const file = path.join(JS_DIR, path.basename(url.pathname));
      return route.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(file, 'utf8') });
    }
    if (url.pathname === `/api/v1/community/${COMMUNITY_ID}/penal-codes`) {
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(PENAL_CODES) });
    }
    if (url.pathname === '/api/v1/arrest-report' && route.request().method() === 'POST') {
      posted.push(route.request().postDataJSON());
      return route.fulfill({ status: 201, contentType: 'application/json', body: '{}' });
    }
    return route.fulfill({ status: 404, body: '' });
  });

  await page.addInitScript(
    ({ origin, communityId, accountCallSign, deptCallSign }) => {
      const w = window as unknown as Record<string, unknown>;
      w.ddConfig = {
        API_URL: origin,
        communityId,
        userId: 'aaaaaaaaaaaaaaaaaaaaaaaa',
        departmentId: 'dddddddddddddddddddddddd',
        userName: 'testuser',
        // The full user document, as every dashboard puts it on ddConfig.
        dbUser: { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', user: { username: 'testuser', callSign: accountCallSign } },
      };
      if (deptCallSign) w._resolvedDeptCallSign = deptCallSign;
    },
    { origin: ORIGIN, communityId: COMMUNITY_ID, accountCallSign: opts.accountCallSign, deptCallSign: opts.deptCallSign },
  );

  await page.goto(`${ORIGIN}/`);
  await page.waitForFunction(() => typeof (window as unknown as { cdShowArrestForm?: unknown }).cdShowArrestForm === 'function');
  await page.evaluate(() => {
    const w = window as unknown as { cdShowArrestForm: (id: string, name: string, data: object) => void };
    w.cdShowArrestForm('eeeeeeeeeeeeeeeeeeeeeeee', 'Jane Arrestee', {
      birthday: '1990-01-15', address: '1 Test Way', height: '180', weight: '75', eyeColor: 'Brown', hairColor: 'Black',
    });
  });
  return posted;
}

async function fillAndSubmit(page: Page) {
  const panel = page.locator('#cd-af-panel');
  await expect(panel).toBeVisible();
  await panel.locator('#cd-af-arr-loc').fill('Vinewood Blvd');
  await panel.locator('.cd-af-cb-item[data-name="Reckless Driving"] .cd-af-cb-label').click();
  await panel.locator('#cd-af-arr-narrative').fill('Fled a traffic stop.');
  await panel.locator('.cd-af-btn-submit').click();
}

test.describe('Arrest form (cd-action-forms.js)', () => {
  test('stores the account call sign as the officer badge', async ({ unauthPage: page }) => {
    const posted = await openHarness(page, { accountCallSign: 'T-1' });
    await fillAndSubmit(page);
    await expect.poll(() => posted.length).toBe(1);

    const report = posted[0].arrestReport as Record<string, unknown>;
    expect(report.officer).toEqual({ name: 'testuser', badgeNumber: 'T-1' });
    expect(report.arrestLocation).toBe('Vinewood Blvd');
    expect(report.charges).toBe('Reckless Driving');
    expect(report.narrative).toBe('Fled a traffic stop.');
    expect((report.arrestee as Record<string, unknown>).id).toBe('eeeeeeeeeeeeeeeeeeeeeeee');
    await expect(page.locator('#cd-af-panel')).not.toHaveClass(/cd-af-open/);
  });

  test('prefers the department call sign the dashboard resolved', async ({ unauthPage: page }) => {
    const posted = await openHarness(page, { accountCallSign: 'T-1', deptCallSign: '1-ADAM-12' });
    await fillAndSubmit(page);
    await expect.poll(() => posted.length).toBe(1);
    expect((posted[0].arrestReport as { officer: unknown }).officer).toEqual({ name: 'testuser', badgeNumber: '1-ADAM-12' });
  });

  test('refuses to submit without the required fields', async ({ unauthPage: page }) => {
    const posted = await openHarness(page, { accountCallSign: 'T-1' });
    await page.locator('#cd-af-panel .cd-af-btn-submit').click();
    await expect(page.locator('.cd-af-error-banner')).toContainText('Arrest location');
    expect(posted).toHaveLength(0);
  });
});

test.describe('Arrest from Person Search (command dashboard)', { tag: '@auth' }, () => {
  let civId = '';
  let civFirst = '';

  test.beforeEach(async () => {
    civFirst = uniqueCivName('Arrestcs');
    civId = await createTestCivilian({ firstName: civFirst, lastName: 'Callsign' });
  });

  test.afterEach(async () => {
    await deleteArrestReportsByArresteeId(civId);
    await deleteCivilianById(civId);
  });

  test('opens, fills and saves an arrest with the officer call sign', async ({ page }) => {
    await page.goto('/command-dashboard');
    await expect(page).not.toHaveURL(/\/login/);

    const search = page.locator('#cd-ps-input').first();
    await expect(search).toBeVisible({ timeout: 15_000 });
    await search.fill(civFirst);

    const row = page.locator(`.cd-ps-item[data-id="${civId}"]`);
    await row.locator('.cd-ps-item-summary').click({ timeout: 10_000 });
    await row.locator('.cd-ps-action-btn', { hasText: /^\W*Arrest$/ }).click();

    const panel = page.locator('#cd-af-panel');
    await expect(panel).toHaveClass(/cd-af-open/);
    await panel.locator('#cd-af-arr-loc').fill('Vinewood Blvd');
    // Seeded communities get the API's default penal codes; take the first.
    const charge = panel.locator('.cd-af-cb-item').first();
    await expect(charge).toBeVisible({ timeout: 10_000 });
    await charge.locator('.cd-af-cb-label').click();
    await panel.locator('#cd-af-arr-narrative').fill('E2E arrest from Person Search.');

    const saved = page.waitForResponse(
      (r) => r.url().endsWith('/api/v1/arrest-report') && r.request().method() === 'POST',
    );
    await panel.locator('.cd-af-btn-submit').click();
    expect((await saved).status()).toBe(201);
    await expect(panel).not.toHaveClass(/cd-af-open/);

    const reports = await getArrestReportsByArresteeId(civId);
    expect(reports).toHaveLength(1);
    // The seeded user's account call sign (e2e/helpers/seed.ts).
    expect(reports[0].arrestReport.officer).toEqual({ name: 'testuser', badgeNumber: 'T-1' });
  });
});
