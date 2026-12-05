/* eslint-env mocha */
var assert = require("assert");
var proxy = require("../app/notifications-proxy");

var API = "https://api.test";
var ME = "aaaaaaaaaaaaaaaaaaaaaaaa";
var SOMEONE = "bbbbbbbbbbbbbbbbbbbbbbbb";

// A stand-in Express app that records the routes register() adds, so each can
// be called directly with a fake request and response.
function fakeApp() {
  var routes = {};
  var add = function (method) {
    return function (path, auth, handler) { routes[method + " " + path] = handler; };
  };
  return { routes: routes, get: add("GET"), put: add("PUT"), delete: add("DELETE"), post: add("POST") };
}

function fakeRes() {
  var res = { statusCode: 200, body: undefined };
  res.status = function (code) { res.statusCode = code; return res; };
  res.json = function (body) { res.body = body; return res; };
  return res;
}

function httpError(status, data) {
  var e = new Error("HTTP " + status);
  e.response = { status: status, data: data || { response: { message: "nope" } } };
  return e;
}

function setup(answer) {
  var calls = [];
  var respond = function (method) {
    return function (url, bodyOrOpts, opts) {
      calls.push({ method: method, url: url, body: method === "POST" || method === "PUT" ? bodyOrOpts : undefined });
      return answer ? answer(method, url) : Promise.resolve({ data: { ok: true } });
    };
  };
  var http = { get: respond("GET"), put: respond("PUT"), delete: respond("DELETE"), post: respond("POST") };
  var app = fakeApp();
  proxy.register(app, { http: http, apiUrl: API, auth: function () {} });
  return { routes: app.routes, calls: calls };
}

function req(opts) {
  return Object.assign({ user: { _id: ME }, query: {}, params: {}, body: {} }, opts || {});
}

describe("notifications-proxy", function () {
  it("lists the session user's notifications, never a user named by the page", async function () {
    var t = setup();
    var res = fakeRes();
    await t.routes["GET /api/v1/user/notifications"](
      req({ query: { limit: "5", page: "2", userId: SOMEONE } }), res);
    assert.strictEqual(res.statusCode, 200);
    assert.deepStrictEqual(t.calls.map(function (c) { return c.url; }), [
      API + "/api/v2/users/" + ME + "/notifications?limit=5&page=2&userId=" + ME,
    ]);
  });

  it("keeps the list page and limit within the API's bounds", async function () {
    var t = setup();
    await t.routes["GET /api/v1/user/notifications"](req({ query: { limit: "5000", page: "0" } }), fakeRes());
    await t.routes["GET /api/v1/user/notifications"](req({ query: { limit: "x", page: "-3" } }), fakeRes());
    assert.deepStrictEqual(t.calls.map(function (c) { return c.url; }), [
      API + "/api/v2/users/" + ME + "/notifications?limit=100&page=1&userId=" + ME,
      API + "/api/v2/users/" + ME + "/notifications?limit=10&page=1&userId=" + ME,
    ]);
  });

  it("marks one read and deletes one for the session user", async function () {
    var t = setup();
    await t.routes["PUT /api/v1/user/notifications/:notificationId/read"](req({ params: { notificationId: "n1" } }), fakeRes());
    await t.routes["DELETE /api/v1/user/notifications/:notificationId"](req({ params: { notificationId: "n1" } }), fakeRes());
    assert.deepStrictEqual(t.calls.map(function (c) { return c.method + " " + c.url; }), [
      "PUT " + API + "/api/v1/user/" + ME + "/notifications/n1/read?userId=" + ME,
      "DELETE " + API + "/api/v1/user/" + ME + "/notifications/n1?userId=" + ME,
    ]);
  });

  it("refuses a notification id that could change the URL", async function () {
    var t = setup();
    for (var bad of ["../read-all", "a/b", "a?userId=x", "", "x".repeat(65)]) {
      var res = fakeRes();
      await t.routes["DELETE /api/v1/user/notifications/:notificationId"](req({ params: { notificationId: bad } }), res);
      assert.strictEqual(res.statusCode, 400, bad);
    }
    assert.strictEqual(t.calls.length, 0);
  });

  it("sends a notification as the session user whatever the page says", async function () {
    var t = setup();
    var res = fakeRes();
    await t.routes["POST /api/v1/users/notifications"](req({
      body: { sentFromID: SOMEONE, sentToID: "cccccccccccccccccccccccc", type: "join_request", data1: "c1", data2: "Test", message: "free text", extra: { $gt: "" } },
    }), res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(t.calls[0].url, API + "/api/v1/users/notifications?userId=" + ME);
    assert.deepStrictEqual(t.calls[0].body, {
      sentFromID: ME, sentToID: "cccccccccccccccccccccccc", type: "join_request",
      data1: "c1", data2: "Test", data3: "", data4: "",
    });
  });

  it("needs a recipient and a type to send", async function () {
    var t = setup();
    var res = fakeRes();
    await t.routes["POST /api/v1/users/notifications"](req({ body: { type: "join_request" } }), res);
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(t.calls.length, 0);
  });

  it("answers 401 without a session user", async function () {
    var t = setup();
    var cases = [
      ["GET /api/v1/user/notifications", {}],
      ["PUT /api/v1/user/notifications/:notificationId/read", { params: { notificationId: "n1" } }],
      ["DELETE /api/v1/user/notifications/:notificationId", { params: { notificationId: "n1" } }],
      ["POST /api/v1/users/notifications", { body: { sentToID: "x", type: "join_request" } }],
    ];
    for (var c of cases) {
      var res = fakeRes();
      await t.routes[c[0]](req(Object.assign({ user: undefined }, c[1])), res);
      assert.strictEqual(res.statusCode, 401, c[0]);
    }
    assert.strictEqual(t.calls.length, 0);
  });

  it("passes the API's refusal through with its status", async function () {
    var t = setup(function () { return Promise.reject(httpError(403)); });
    var res = fakeRes();
    await t.routes["GET /api/v1/user/notifications"](req(), res);
    assert.strictEqual(res.statusCode, 403);
    assert.deepStrictEqual(res.body, { response: { message: "nope" } });
  });

  it("reads the user id from a Mongoose document session", function () {
    assert.strictEqual(proxy.sessionUserId({ user: { _doc: { _id: ME } } }), ME);
    assert.strictEqual(proxy.sessionUserId({ user: { _id: ME } }), ME);
    assert.strictEqual(proxy.sessionUserId({}), "");
  });
});
