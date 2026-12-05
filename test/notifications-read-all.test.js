/* eslint-env mocha */
var assert = require("assert");
var { markAllNotificationsRead } = require("../app/notifications-read-all");

var API = "https://api.test";
var USER = "aaaaaaaaaaaaaaaaaaaaaaaa";

function httpError(status) {
  var e = new Error("HTTP " + status);
  e.response = { status: status, data: {} };
  return e;
}

// A stand-in for axios that records calls and answers from a script.
function fakeHttp(opts) {
  var calls = [];
  return {
    calls: calls,
    put: function (url, body) {
      calls.push(["PUT", url, body]);
      return opts.put(url, body);
    },
    get: function (url) {
      calls.push(["GET", url]);
      return opts.get(url);
    },
  };
}

function notification(i, seen) {
  return { notificationId: "n" + i, seen: seen };
}

describe("notifications-read-all", function () {
  it("calls the bulk endpoint for the session user and returns its count", async function () {
    var http = fakeHttp({ put: function () { return Promise.resolve({ data: { updated: 7 } }); } });

    var updated = await markAllNotificationsRead(http, API, USER);

    assert.strictEqual(updated, 7);
    assert.deepStrictEqual(http.calls, [
      ["PUT", API + "/api/v1/user/" + USER + "/notifications/read-all?userId=" + USER, undefined],
    ]);
  });

  it("answers 0 when nothing was unread", async function () {
    var http = fakeHttp({ put: function () { return Promise.resolve({ data: { updated: 0 } }); } });
    assert.strictEqual(await markAllNotificationsRead(http, API, USER), 0);
  });

  it("passes an API refusal straight through, with no fallback", async function () {
    var http = fakeHttp({ put: function () { return Promise.reject(httpError(403)); } });

    await assert.rejects(markAllNotificationsRead(http, API, USER), /HTTP 403/);
    assert.strictEqual(http.calls.length, 1);
  });

  [404, 405].forEach(function (status) {
    it("falls back to one read per unread notification when the API answers " + status, async function () {
      // 150 notifications over two pages; every third one is already read.
      var all = [];
      for (var i = 0; i < 150; i++) all.push(notification(i, i % 3 === 0));
      var http = fakeHttp({
        put: function (url) {
          return /read-all/.test(url) ? Promise.reject(httpError(status)) : Promise.resolve({ data: {} });
        },
        get: function (url) {
          var page = Number(/page=(\d+)/.exec(url)[1]);
          return Promise.resolve({
            data: { notifications: all.slice((page - 1) * 100, page * 100), total: all.length },
          });
        },
      });

      var updated = await markAllNotificationsRead(http, API, USER);

      var unread = all.filter(function (n) { return !n.seen; });
      assert.strictEqual(updated, unread.length);
      var gets = http.calls.filter(function (c) { return c[0] === "GET"; });
      assert.deepStrictEqual(gets.map(function (c) { return c[1]; }), [
        API + "/api/v2/users/" + USER + "/notifications?limit=100&page=1&userId=" + USER,
        API + "/api/v2/users/" + USER + "/notifications?limit=100&page=2&userId=" + USER,
      ]);
      var reads = http.calls.filter(function (c) { return c[0] === "PUT" && /\/read\?userId=/.test(c[1]); });
      assert.deepStrictEqual(
        reads.map(function (c) { return c[1]; }),
        unread.map(function (n) { return API + "/api/v1/user/" + USER + "/notifications/" + n.notificationId + "/read?userId=" + USER; })
      );
    });
  });

  it("fails the whole request if a fallback read fails, so the page keeps its state", async function () {
    var http = fakeHttp({
      put: function (url) {
        if (/read-all/.test(url)) return Promise.reject(httpError(404));
        return Promise.reject(httpError(500));
      },
      get: function () {
        return Promise.resolve({ data: { notifications: [notification(1, false)], total: 1 } });
      },
    });

    await assert.rejects(markAllNotificationsRead(http, API, USER), /HTTP 500/);
  });
});
