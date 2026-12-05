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

function stubList(page: Page, items: StubNotification[]) {
  return page.route('**/api/v2/users/*/notifications*', (route: Route) =>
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
