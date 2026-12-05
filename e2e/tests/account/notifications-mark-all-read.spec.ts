import { test, expect } from '@playwright/test';
import type { Page, Route } from '@playwright/test';

// "Mark all read" on the website's two notification panels: the command and
// department dashboards (public/js/dd-notifications.js) and the classic pages
// (public/js/notifications.js + views/partials/notificationModal.ejs).
//
// The list is stubbed so the assertions do not depend on what else the shared
// test user has been sent. The button's own request goes to this server, which
// adds the gateway secret before calling the API; the test stack runs without
// that secret, so it is stubbed too, and the last test checks the unstubbed
// route instead: it reaches the API, and the API refuses a caller it cannot
// identify.

const MARK_ALL = '/api/v1/user/notifications/read-all';
const ERROR_TEXT = "Couldn't mark notifications read. Try again.";

type StubNotification = { notificationId: string; seen: boolean };

/** This server's same-origin list route (app/notifications-proxy.js). */
const isListRoute = (url: URL) => url.pathname === '/api/v1/user/notifications';

function stubList(page: Page, items: StubNotification[]) {
  return page.route(isListRoute, (route: Route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        notifications: items.map((n, i) => ({
          ...n,
          type: 'notification',
          message: 'E2E notice',
          data2: `#${i + 1}`,
          senderUsername: 'testuser',
          timeAgo: 'Just now',
          createdAt: new Date(Date.UTC(2026, 11, 4, 12, 0, 60 - i)).toISOString(),
        })),
        total: items.length,
        unseenCount: items.filter((n) => !n.seen).length,
        page: 1,
        limit: 100,
      }),
    }),
  );
}

/** Answers the website's mark-all route; returns the requests it saw. */
async function stubMarkAll(page: Page, status: number, updated = 0) {
  const seen: string[] = [];
  await page.route(`**${MARK_ALL}`, (route: Route) => {
    seen.push(route.request().method());
    return route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(status === 200 ? { updated } : { error: 'boom' }),
    });
  });
  return seen;
}

const MIXED: StubNotification[] = [
  { notificationId: 'e2e-n1', seen: false },
  { notificationId: 'e2e-n2', seen: false },
  { notificationId: 'e2e-n3', seen: true },
];

test.describe('Mark all read: command dashboard panel', { tag: '@auth' }, () => {
  async function openPanel(page: Page) {
    await page.goto('/command-dashboard');
    await expect(page).not.toHaveURL(/\/login/);
    await page.waitForFunction(() => typeof (window as unknown as { ddOpenNotifications?: unknown }).ddOpenNotifications === 'function');
    await page.evaluate(() => (window as unknown as { ddOpenNotifications: () => void }).ddOpenNotifications());
    await expect(page.locator('#dd-notif-panel')).toHaveClass(/dd-notif-open/);
  }

  test('marks every row read in place and clears the badge', async ({ page }) => {
    await stubList(page, MIXED);
    const calls = await stubMarkAll(page, 200, 2);
    await openPanel(page);

    const button = page.locator('#dd-notif-mark-all');
    await expect(button).toBeVisible();
    await expect(button).toHaveText('Mark all read');
    await expect(page.locator('#dd-notif-list .dd-notif-item-unseen')).toHaveCount(2);
    await expect(page.locator('#dd-notif-count')).toHaveText('2');

    await button.click();

    await expect(page.locator('#dd-notif-list .dd-notif-item-unseen')).toHaveCount(0);
    await expect(page.locator('#dd-notif-list .dd-notif-item')).toHaveCount(3);
    await expect(page.locator('#dd-notif-count')).toBeHidden();
    await expect(page.locator('#dd-notif-header-badge')).toBeHidden();
    await expect(button).toBeHidden();
    expect(calls).toEqual(['PUT']);
  });

  test('keeps everything as it was and shows the error toast when it fails', async ({ page }) => {
    await stubList(page, MIXED);
    await stubMarkAll(page, 500);
    await openPanel(page);

    await page.locator('#dd-notif-mark-all').click();

    await expect(page.getByText(ERROR_TEXT)).toBeVisible();
    await expect(page.locator('#dd-notif-list .dd-notif-item-unseen')).toHaveCount(2);
    await expect(page.locator('#dd-notif-count')).toHaveText('2');
    await expect(page.locator('#dd-notif-mark-all')).toBeVisible();
    await expect(page.locator('#dd-notif-mark-all')).toBeEnabled();
  });

  test('does not offer the button when nothing is unread', async ({ page }) => {
    await stubList(page, [{ notificationId: 'e2e-r1', seen: true }]);
    await openPanel(page);

    await expect(page.locator('#dd-notif-list .dd-notif-item')).toHaveCount(1);
    await expect(page.locator('#dd-notif-mark-all')).toBeHidden();
  });
});

test.describe('Mark all read: classic notification modal', { tag: '@auth' }, () => {
  async function openModal(page: Page) {
    await page.goto('/communities');
    await expect(page).not.toHaveURL(/\/login/);
    await page.locator('#notificationBtn').click();
    await expect(page.locator('#notificationModal')).toBeVisible();
  }

  const unseenRows = (page: Page) =>
    page.locator('#notification-list .notification-item').filter({ has: page.locator('div[style*="border-radius: 50%"]') });

  test('marks every row read in place and clears the badge', async ({ page }) => {
    await stubList(page, MIXED);
    const calls = await stubMarkAll(page, 200, 2);
    await openModal(page);

    const button = page.locator('#notification-mark-all');
    await expect(button).toBeVisible();
    await expect(button).toHaveText('Mark all read');
    await expect(unseenRows(page)).toHaveCount(2);

    await button.click();

    await expect(unseenRows(page)).toHaveCount(0);
    await expect(page.locator('#notification-list .notification-item')).toHaveCount(3);
    await expect(page.locator('#notificationBadge')).not.toHaveClass(/\bshow\b/);
    await expect(button).toBeHidden();
    expect(calls).toEqual(['PUT']);
  });

  test('keeps everything as it was and shows the error when it fails', async ({ page }) => {
    await stubList(page, MIXED);
    await stubMarkAll(page, 500);
    await openModal(page);

    await page.locator('#notification-mark-all').click();

    await expect(page.getByText(ERROR_TEXT)).toBeVisible();
    await expect(unseenRows(page)).toHaveCount(2);
    await expect(page.locator('#notificationBadge')).toHaveClass(/\bshow\b/);
    await expect(page.locator('#notification-mark-all')).toBeVisible();
  });

  test('does not offer the button when nothing is unread', async ({ page }) => {
    await stubList(page, [{ notificationId: 'e2e-r1', seen: true }]);
    await openModal(page);

    await expect(page.locator('#notification-list .notification-item')).toHaveCount(1);
    await expect(page.locator('#notification-mark-all')).toBeHidden();
  });
});

test.describe('Mark all read: website route', { tag: '@auth' }, () => {
  test('needs a login', async ({ browser }) => {
    const context = await browser.newContext({ storageState: undefined });
    const res = await context.request.put(MARK_ALL);
    expect(res.status()).toBe(401);
    await context.close();
  });

  test('reaches the API, which refuses a caller it cannot identify', async ({ page }) => {
    // The test stack has no gateway secret, so the API cannot trust the
    // session user this route sends, and must refuse rather than clear the
    // bell. In production the secret is set and the same call succeeds.
    const res = await page.request.put(MARK_ALL);
    expect(res.status()).toBe(401);
    expect(JSON.stringify(await res.json())).toContain('authentication required');
  });
});

// "Load More" on both panels. The v2 list is 1-based and treats page 0 as
// page 1; the panels used to start at 0, so the first Load More fetched the
// first page again and users had to press it twice.
test.describe('Notification panels: Load More', { tag: '@auth' }, () => {
  const TOTAL = 150;

  /** Serves TOTAL notifications in pages of `limit`; records the list pages asked for. */
  async function stubPagedList(page: Page) {
    const pages: number[] = [];
    await page.route(isListRoute, (route: Route) => {
      const url = new URL(route.request().url());
      const limit = Number(url.searchParams.get('limit'));
      const requested = Number(url.searchParams.get('page'));
      // The badge count asks for one item; only the list's own pages matter here.
      if (limit > 1) pages.push(requested);
      const p = Math.max(1, requested);
      const start = (p - 1) * limit;
      const items = Array.from({ length: Math.max(0, Math.min(limit, TOTAL - start)) }, (_, i) => {
        const n = start + i;
        return {
          notificationId: `e2e-p${n}`,
          seen: true,
          type: 'notification',
          message: 'E2E notice',
          data2: `#${n}`,
          senderUsername: 'testuser',
          timeAgo: 'Just now',
          createdAt: new Date(Date.UTC(2026, 11, 4, 12, 0, 0) - n * 1000).toISOString(),
        };
      });
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ notifications: items, total: TOTAL, unseenCount: 0, page: p, limit }),
      });
    });
    return pages;
  }

  test('command dashboard: Load More asks for page 2, not page 1 again', async ({ page }) => {
    const pages = await stubPagedList(page);
    await page.goto('/command-dashboard');
    await page.waitForFunction(() => typeof (window as unknown as { ddOpenNotifications?: unknown }).ddOpenNotifications === 'function');
    await page.evaluate(() => (window as unknown as { ddOpenNotifications: () => void }).ddOpenNotifications());

    await expect(page.locator('#dd-notif-list .dd-notif-item')).toHaveCount(100);
    await page.locator('#dd-notif-load-more-btn').click();

    // One press shows everything: the second page arrives, nothing repeats.
    await expect(page.locator('#dd-notif-list .dd-notif-item')).toHaveCount(TOTAL);
    expect(pages).toEqual([1, 2]);
    await expect(page.locator('#dd-notif-load-more')).toBeHidden();
  });

  test('classic modal: Load More asks for page 2, not page 1 again', async ({ page }) => {
    const pages = await stubPagedList(page);
    await page.goto('/communities');
    await page.locator('#notificationBtn').click();

    await expect(page.locator('#notification-list .notification-item')).toHaveCount(100);
    await page.locator('#notification-load-more button').click();

    await expect(page.locator('#notification-list .notification-item')).toHaveCount(TOTAL);
    expect(pages).toEqual([1, 2]);
    await expect(page.locator('#notification-load-more')).toBeHidden();
  });
});

// The notification routes act only for the logged-in user. The browser calls
// this server, which names the user from the session; the API serves no one
// it cannot identify.
test.describe('Notification routes: who is asking', { tag: '@auth' }, () => {
  const API_URL = process.env.POLICE_CAD_API_URL || 'http://localhost:8081';
  const TEST_USER_ID = 'aaaaaaaaaaaaaaaaaaaaaaaa';

  test("this server's notification routes need a login", async ({ browser }) => {
    const context = await browser.newContext({ storageState: undefined });
    const r = context.request;
    expect((await r.get('/api/v1/user/notifications')).status()).toBe(401);
    expect((await r.put('/api/v1/user/notifications/n1/read')).status()).toBe(401);
    expect((await r.delete('/api/v1/user/notifications/n1')).status()).toBe(401);
    expect((await r.post('/api/v1/users/notifications', { data: { sentToID: TEST_USER_ID, type: 'join_request' } })).status()).toBe(401);
    await context.close();
  });

  test('the logged-in list reaches the API on behalf of the session user', async ({ page }) => {
    // The test stack has no gateway secret, so the API cannot trust the user
    // this server names and refuses; in production the secret is set and the
    // list comes back. A 401 from the API (not a 404) shows the route is wired.
    const res = await page.request.get('/api/v1/user/notifications?limit=1&page=1');
    expect(res.status()).toBe(401);
    expect(JSON.stringify(await res.json())).toContain('authentication required');
  });

  test('the API serves no notifications to a caller it cannot identify', async ({ playwright }) => {
    const api = await playwright.request.newContext({ baseURL: API_URL, extraHTTPHeaders: { 'User-Agent': 'okhttp/4.9.0' } });
    const list = await api.get(`/api/v2/users/${TEST_USER_ID}/notifications?limit=1&page=1`);
    expect(list.status()).toBe(401);
    const listV1 = await api.get(`/api/v1/users/${TEST_USER_ID}/notifications`);
    expect(listV1.status()).toBe(401);
    const read = await api.put(`/api/v1/user/${TEST_USER_ID}/notifications/n1/read`);
    expect(read.status()).toBe(401);
    const del = await api.delete(`/api/v1/user/${TEST_USER_ID}/notifications/n1`);
    expect(del.status()).toBe(401);
    const send = await api.post('/api/v1/users/notifications', {
      data: { sentFromID: TEST_USER_ID, sentToID: TEST_USER_ID, type: 'join_request' },
    });
    expect(send.status()).toBe(401);
    await api.dispose();
  });
});
