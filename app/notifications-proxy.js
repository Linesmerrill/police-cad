// The website's notification calls, made from this server for the logged-in
// user.
//
// The API serves a user's notifications only to that user. It identifies a
// website caller by the gateway secret, which the axios interceptor adds
// (app/api-key-interceptor.js) and which never reaches the browser, together
// with ?userId=, which is filled in here from the session. So the browser
// calls these same-origin routes and never names a user itself:
//
//   GET    /api/v1/user/notifications?limit=&page=      the list (API v2 shape)
//   PUT    /api/v1/user/notifications/:id/read           mark one read
//   DELETE /api/v1/user/notifications/:id                delete one
//   POST   /api/v1/users/notifications                   send one, as yourself
//
// "Mark all read" has its own route (app/notifications-read-all.js).

const LIST_MAX_LIMIT = 100; // the API's maximum page size

function sessionUserId(req) {
  const u = req && req.user;
  if (!u) return "";
  const doc = u._doc || u;
  return doc && doc._id ? String(doc._id) : "";
}

function isNotificationId(id) {
  // Notification ids are ObjectId hex strings; anything else never matches
  // one, so refuse it rather than forward it into a URL.
  return typeof id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(id);
}

function clampInt(value, fallback, min, max) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** API URLs for the session user. Exported for tests. */
function apiPaths(apiUrl, userId) {
  const id = encodeURIComponent(userId);
  const who = `userId=${id}`;
  return {
    list: (limit, page) =>
      `${apiUrl}/api/v2/users/${id}/notifications?limit=${limit}&page=${page}&${who}`,
    read: (nid) => `${apiUrl}/api/v1/user/${id}/notifications/${encodeURIComponent(nid)}/read?${who}`,
    remove: (nid) => `${apiUrl}/api/v1/user/${id}/notifications/${encodeURIComponent(nid)}?${who}`,
    send: () => `${apiUrl}/api/v1/users/notifications?${who}`,
  };
}

/**
 * The body forwarded when sending a notification. The sender is always the
 * session user; the page only chooses the recipient, the type and the data
 * fields the API words the message from.
 */
function sendBody(userId, body) {
  const b = body || {};
  const str = (v) => (typeof v === "string" ? v : "");
  return {
    sentFromID: userId,
    sentToID: str(b.sentToID),
    type: str(b.type),
    data1: str(b.data1),
    data2: str(b.data2),
    data3: str(b.data3),
    data4: str(b.data4),
  };
}

function relay(res, error, fallbackMessage, logTag) {
  console.error(`[notifications] ${logTag} failed:`, error.message);
  if (error.response) {
    return res.status(error.response.status).json(error.response.data || {});
  }
  return res.status(500).json({ error: fallbackMessage });
}

/**
 * Registers the routes. `http` is axios; `auth` is the session check every
 * route sits behind.
 */
function register(app, { http, apiUrl, auth }) {
  app.get("/api/v1/user/notifications", auth, async (req, res) => {
    const userId = sessionUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const limit = clampInt(req.query.limit, 10, 1, LIST_MAX_LIMIT);
    const page = clampInt(req.query.page, 1, 1, 100000);
    try {
      const { data } = await http.get(apiPaths(apiUrl, userId).list(limit, page));
      res.json(data);
    } catch (error) {
      relay(res, error, "Failed to load notifications", "list");
    }
  });

  app.put("/api/v1/user/notifications/:notificationId/read", auth, async (req, res) => {
    const userId = sessionUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const nid = req.params.notificationId;
    if (!isNotificationId(nid)) return res.status(400).json({ error: "Invalid notification ID" });
    try {
      const { data } = await http.put(apiPaths(apiUrl, userId).read(nid), { seen: true });
      res.json(data || {});
    } catch (error) {
      relay(res, error, "Failed to mark notification read", "read");
    }
  });

  app.delete("/api/v1/user/notifications/:notificationId", auth, async (req, res) => {
    const userId = sessionUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const nid = req.params.notificationId;
    if (!isNotificationId(nid)) return res.status(400).json({ error: "Invalid notification ID" });
    try {
      const { data } = await http.delete(apiPaths(apiUrl, userId).remove(nid));
      res.json(data || {});
    } catch (error) {
      relay(res, error, "Failed to delete notification", "delete");
    }
  });

  app.post("/api/v1/users/notifications", auth, async (req, res) => {
    const userId = sessionUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const body = sendBody(userId, req.body);
    if (!body.sentToID || !body.type) {
      return res.status(400).json({ error: "sentToID and type are required" });
    }
    try {
      const { data } = await http.post(apiPaths(apiUrl, userId).send(), body, {
        headers: { "Content-Type": "application/json" },
      });
      res.json(data || {});
    } catch (error) {
      relay(res, error, "Failed to send notification", "send");
    }
  });
}

module.exports = { register, apiPaths, sendBody, sessionUserId, isNotificationId, clampInt };
