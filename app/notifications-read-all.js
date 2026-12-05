// "Mark all read" for the website's notification panels.
//
// The browser calls PUT /api/v1/user/notifications/read-all on this server,
// never the API directly. The API only lets a user clear their own bell, and
// it believes who the caller is only from a bearer token or from this server:
// the axios interceptor (app/api-key-interceptor.js) adds the gateway secret,
// and the user ID here comes from the logged-in session, so a page cannot
// clear somebody else's notifications by naming them.
//
// Until the API's bulk endpoint is deployed it answers 404 (or 405, since the
// path also matches the single-notification DELETE route). Then this falls
// back to marking each unread notification read, one request at a time, so the
// button works whichever of the two is deployed first. The fallback can go
// once police-cad-api has PUT /notifications/read-all in production.

const PAGE_LIMIT = 100; // the API's maximum for the v2 list
const MAX_PAGES = 100;  // 10,000 notifications: a backstop, never a real limit

function isMissingEndpoint(error) {
  const status = error && error.response && error.response.status;
  return status === 404 || status === 405;
}

async function unreadNotificationIds(http, apiUrl, userId) {
  const ids = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data } = await http.get(
      `${apiUrl}/api/v2/users/${userId}/notifications?limit=${PAGE_LIMIT}&page=${page}&userId=${userId}`
    );
    const items = (data && Array.isArray(data.notifications)) ? data.notifications : [];
    for (const n of items) {
      if (n && !n.seen && n.notificationId) ids.push(String(n.notificationId));
    }
    const total = Number(data && data.total) || 0;
    if (items.length === 0 || page * PAGE_LIMIT >= total) break;
  }
  return ids;
}

/**
 * Marks every unread notification of `userId` read. Resolves to the number
 * marked; rejects with the API's error when it fails.
 *
 * @param {{ put: Function, get: Function }} http  axios, or a stand-in in tests
 */
async function markAllNotificationsRead(http, apiUrl, userId) {
  const id = encodeURIComponent(String(userId));
  try {
    const { data } = await http.put(
      `${apiUrl}/api/v1/user/${id}/notifications/read-all?userId=${id}`
    );
    return Number(data && data.updated) || 0;
  } catch (error) {
    if (!isMissingEndpoint(error)) throw error;
  }

  const ids = await unreadNotificationIds(http, apiUrl, id);
  for (const nid of ids) {
    await http.put(
      `${apiUrl}/api/v1/user/${id}/notifications/${encodeURIComponent(nid)}/read?userId=${id}`,
      { seen: true }
    );
  }
  return ids.length;
}

module.exports = { markAllNotificationsRead, isMissingEndpoint };
