import { test, expect } from '@playwright/test';
import type { Page, Route } from '@playwright/test';

// Unread notifications have to be obvious at a glance. They used to be a 4-6%
// blue tint with the same text colour as read ones, which disappeared on the
// dark panels. Unread rows now carry a cyan bar on the left edge, a 12% tint,
// full-strength text and a dot; read rows keep the plain background and
// dimmer text. Checked on the command dashboard panel (dd-notifications.js)
// and the classic modal (notifications.js).

// The list is served either straight by the API or through this server's
// same-origin route; stub whichever the page asks for.
const isList = (url: URL) =>
  url.pathname === '/api/v1/user/notifications' || /\/api\/v2\/users\/[^/]+\/notifications$/.test(url.pathname);

const ITEMS = [
  { notificationId: 'style-1', seen: false },
  { notificationId: 'style-2', seen: true },
  { notificationId: 'style-3', seen: false },
].map((n, i) => ({
  ...n,
  type: 'notification',
  message: 'E2E notice',
  data2: `#${i + 1}`,
  senderUsername: 'testuser',
  timeAgo: 'Just now',
  createdAt: new Date(Date.UTC(2026, 11, 5, 12, 0, 59 - i)).toISOString(),
}));

function stubList(page: Page) {
  return page.route(isList, (route: Route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ notifications: ITEMS, total: ITEMS.length, unseenCount: 2, page: 1, limit: 100 }),
    }),
  );
}

type RowStyle = { bg: string; bar: string; text: string; dot: boolean; sr: string };

async function rowStyles(page: Page, rowSelector: string, messageSelector: string, dotSelector: string) {
  return page.evaluate(
    ([rows, msg, dot]) =>
      [...document.querySelectorAll(rows)].map((row) => {
        const cs = getComputedStyle(row);
        const m = row.querySelector(msg) as HTMLElement;
        return {
          bg: cs.backgroundColor,
          bar: cs.boxShadow,
          text: getComputedStyle(m).color,
          dot: !!row.querySelector(dot),
          sr: (m.textContent || '').includes(', Unread') ? 'Unread' : '',
        };
      }),
    [rowSelector, messageSelector, dotSelector],
  ) as Promise<RowStyle[]>;
}

function expectUnread(s: RowStyle) {
  expect(s.bg).toBe('rgba(56, 189, 248, 0.12)');
  expect(s.bar).toContain('rgb(56, 189, 248) 3px 0px 0px 0px inset');
  expect(s.text).toBe('rgb(241, 245, 249)');
  expect(s.dot).toBe(true);
  expect(s.sr).toBe('Unread');
}

function expectRead(s: RowStyle) {
  expect(s.bg).toBe('rgba(0, 0, 0, 0)');
  expect(s.bar).toBe('none');
  expect(s.text).toBe('rgb(148, 163, 184)');
  expect(s.dot).toBe(false);
  expect(s.sr).toBe('');
}

test.describe('Unread notifications stand out', { tag: '@auth' }, () => {
  test('command dashboard panel', async ({ page }) => {
    await stubList(page);
    await page.goto('/command-dashboard');
    await page.waitForFunction(() => typeof (window as unknown as { ddOpenNotifications?: unknown }).ddOpenNotifications === 'function');
    await page.evaluate(() => (window as unknown as { ddOpenNotifications: () => void }).ddOpenNotifications());
    await expect(page.locator('#dd-notif-list .dd-notif-item')).toHaveCount(3);

    const [a, b, c] = await rowStyles(page, '#dd-notif-list .dd-notif-item', '.dd-notif-message', '.dd-notif-dot');
    expectUnread(a);
    expectRead(b);
    expectUnread(c);
  });

  test('classic notifications modal', async ({ page }) => {
    await stubList(page);
    await page.goto('/communities');
    await page.locator('#notificationBtn').click();
    await expect(page.locator('#notification-list .notification-item')).toHaveCount(3);

    const [a, b, c] = await rowStyles(page, '#notification-list .notification-item', 'p', '.notification-unread-dot');
    expectUnread(a);
    expectRead(b);
    expectUnread(c);
  });
});
