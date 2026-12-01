// Unit tests for public/js/cloudinary-upload.js: the storage decision, the
// R2 upload flow, the Cloudinary fallback, and the image-sizing plan. The
// canvas resize itself runs in a browser and is covered by
// e2e/tests/community/storage-upload.spec.ts.
var assert = require("assert");
var fs = require("fs");
var path = require("path");

var LPCUpload = require("../public/js/cloudinary-upload.js");

// A scripted fetch: each call is matched against the routes in order and
// recorded, so a test can assert exactly what was requested.
function fakeFetch(routes) {
  var calls = [];
  var fn = async function (url, init) {
    init = init || {};
    calls.push({ url: url, method: init.method || "GET", headers: init.headers || {}, body: init.body });
    for (var i = 0; i < routes.length; i++) {
      if (routes[i].match(url, init)) return routes[i].respond(url, init);
    }
    throw new Error("unexpected fetch: " + (init.method || "GET") + " " + url);
  };
  fn.calls = calls;
  return fn;
}

function json(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status: status,
    json: async function () {
      return body;
    },
  };
}

function on(method, pathPart, respond) {
  return {
    match: function (url, init) {
      return (init.method || "GET") === method && url.indexOf(pathPart) !== -1;
    },
    respond: typeof respond === "function" ? respond : function () {
      return respond;
    },
  };
}

var R2_CONFIG = json(200, { provider: "r2", imageMaxWidth: 800, maxBytes: { image: 5242880, map: 15728640, audio: 2097152 } });
var SIGNED = json(200, {
  provider: "r2",
  method: "PUT",
  uploadUrl: "https://acct.r2.cloudflarestorage.com/lpc-images/tones/abc.mp3?X-Amz-Signature=x",
  headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=31536000, immutable" },
  key: "tones/abc.mp3",
  publicUrl: "https://images.linespolice-cad.com/tones/abc.mp3",
});

function blob(type, size, name) {
  var b = new Blob([new Uint8Array(size)], { type: type });
  if (name) b.name = name;
  return b;
}

describe("storage upload helper", function () {
  var originalWarn;
  beforeEach(function () {
    LPCUpload.resetConfigCache();
    // The fallback paths warn by design; keep the test output readable.
    originalWarn = console.warn;
    console.warn = function () {};
  });
  afterEach(function () {
    console.warn = originalWarn;
  });

  describe("isCloudinaryUrl", function () {
    it("is true only for the Cloudinary delivery host", function () {
      assert.equal(LPCUpload.isCloudinaryUrl("https://res.cloudinary.com/dqtwwvm7p/image/upload/v1/a.jpg"), true);
      assert.equal(LPCUpload.isCloudinaryUrl("http://res.cloudinary.com/x/a.jpg"), true);
      assert.equal(LPCUpload.isCloudinaryUrl("https://images.linespolice-cad.com/civilians/a.jpg"), false);
      assert.equal(LPCUpload.isCloudinaryUrl("https://evil.test/?u=https://res.cloudinary.com/"), false);
      assert.equal(LPCUpload.isCloudinaryUrl("https://res.cloudinary.com.evil.test/a.jpg"), false);
      assert.equal(LPCUpload.isCloudinaryUrl(null), false);
    });
  });

  describe("folderKind", function () {
    it("maps folders and the map preset to kinds", function () {
      assert.equal(LPCUpload.folderKind("community-maps"), "map");
      assert.equal(LPCUpload.folderKind("anything", "community-maps"), "map");
      assert.equal(LPCUpload.folderKind("tones"), "audio");
      assert.equal(LPCUpload.folderKind("civilians"), "image");
    });
  });

  describe("planImage (replicates ml_default: c_scale,w_800)", function () {
    it("scales a wide JPEG to 800px wide, keeping the aspect ratio", function () {
      var plan = LPCUpload.planImage({ type: "image/jpeg", width: 1600, height: 900 }, 800);
      assert.deepEqual(plan, { reencode: true, width: 800, height: 450, outputType: "image/jpeg" });
    });

    it("caps width only, so a tall portrait stays tall", function () {
      var plan = LPCUpload.planImage({ type: "image/jpeg", width: 1000, height: 4000 }, 800);
      assert.equal(plan.width, 800);
      assert.equal(plan.height, 3200);
    });

    it("never upscales", function () {
      var plan = LPCUpload.planImage({ type: "image/png", width: 400, height: 400 }, 800);
      assert.equal(plan.width, 400);
      assert.equal(plan.height, 400);
    });

    it("re-encodes every JPEG, even a small one, so EXIF/GPS is dropped", function () {
      assert.equal(LPCUpload.planImage({ type: "image/jpeg", width: 300, height: 300 }, 800).reencode, true);
      assert.equal(LPCUpload.planImage({ type: "image/jpg", width: 300, height: 300 }, 800).outputType, "image/jpeg");
    });

    it("passes small PNG and WebP through, and keeps their format when resizing", function () {
      assert.equal(LPCUpload.planImage({ type: "image/png", width: 500, height: 500 }, 800).reencode, false);
      assert.equal(LPCUpload.planImage({ type: "image/webp", width: 500, height: 500 }, 800).reencode, false);
      var png = LPCUpload.planImage({ type: "image/png", width: 2000, height: 1000 }, 800);
      assert.deepEqual(png, { reencode: true, width: 800, height: 400, outputType: "image/png" });
    });

    it("never touches a GIF, which a canvas would flatten to one frame", function () {
      var plan = LPCUpload.planImage({ type: "image/gif", width: 2000, height: 1000 }, 800);
      assert.equal(plan.reencode, false);
      assert.equal(plan.outputType, "image/gif");
    });

    it("converts formats the API does not accept (HEIC, BMP) to JPEG", function () {
      assert.equal(LPCUpload.planImage({ type: "image/heic", width: 500, height: 500 }, 800).outputType, "image/jpeg");
      assert.equal(LPCUpload.planImage({ type: "image/bmp", width: 500, height: 500 }, 800).reencode, true);
    });

    it("falls back to 800 when the server sends no width", function () {
      assert.equal(LPCUpload.planImage({ type: "image/jpeg", width: 1600, height: 1600 }, 0).width, 800);
    });
  });

  describe("contentTypeFor", function () {
    it("fills in audio types from the extension when the picker leaves them out", function () {
      assert.equal(LPCUpload.contentTypeFor(blob("", 1, "siren.MP3"), "audio"), "audio/mpeg");
      assert.equal(LPCUpload.contentTypeFor(blob("", 1, "a.wav"), "audio"), "audio/wav");
      assert.equal(LPCUpload.contentTypeFor(blob("application/octet-stream", 1, "a.ogg"), "audio"), "audio/ogg");
      assert.equal(LPCUpload.contentTypeFor(blob("audio/x-wav", 1, "a.wav"), "audio"), "audio/x-wav");
    });

    it("leaves image types alone", function () {
      assert.equal(LPCUpload.contentTypeFor(blob("image/png", 1, "a.jpg"), "image"), "image/png");
    });
  });

  describe("getStorageConfig", function () {
    it("is Cloudinary unless the API explicitly says r2", async function () {
      var cases = [
        json(200, { provider: "cloudinary" }),
        json(200, { provider: "R2" }),
        json(200, {}),
        json(200, null),
        json(404, { provider: "r2" }),
        json(500, {}),
      ];
      for (var i = 0; i < cases.length; i++) {
        LPCUpload.resetConfigCache();
        var res = cases[i];
        var f = fakeFetch([on("GET", "/api/v1/storage/config", res)]);
        var cfg = await LPCUpload.getStorageConfig({ fetch: f, apiBase: "http://api.test" });
        assert.equal(cfg.provider, "cloudinary", "case " + i);
      }
    });

    it("is Cloudinary when the request itself fails", async function () {
      var f = fakeFetch([]);
      var cfg = await LPCUpload.getStorageConfig({ fetch: f, apiBase: "http://api.test" });
      assert.equal(cfg.provider, "cloudinary");
    });

    it("reads r2 and its limits, and caches the answer briefly", async function () {
      var f = fakeFetch([on("GET", "http://api.test/api/v1/storage/config", R2_CONFIG)]);
      var a = await LPCUpload.getStorageConfig({ fetch: f, apiBase: "http://api.test" });
      var b = await LPCUpload.getStorageConfig({ fetch: f, apiBase: "http://api.test" });
      assert.equal(a.provider, "r2");
      assert.equal(a.imageMaxWidth, 800);
      assert.strictEqual(a, b);
      assert.equal(f.calls.length, 1);
    });
  });

  describe("tryR2Upload", function () {
    it("returns null and signs nothing while uploads go to Cloudinary", async function () {
      var f = fakeFetch([on("GET", "/api/v1/storage/config", json(200, { provider: "cloudinary" }))]);
      var url = await LPCUpload.tryR2Upload(blob("audio/mpeg", 10, "a.mp3"), { folder: "tones", fetch: f, apiBase: "" });
      assert.strictEqual(url, null);
      assert.equal(f.calls.length, 1);
    });

    it("signs the exact size and type, PUTs with the signed headers, returns the public URL", async function () {
      var put;
      var f = fakeFetch([
        on("GET", "/api/v1/storage/config", R2_CONFIG),
        on("POST", "/api/v1/storage/upload-url", SIGNED),
        on("PUT", "r2.cloudflarestorage.com", function (url, init) {
          put = init;
          return json(200, {});
        }),
      ]);
      var file = blob("", 1234, "siren.mp3");
      var url = await LPCUpload.tryR2Upload(file, { folder: "tones", kind: "audio", fetch: f, apiBase: "" });

      assert.equal(url, "https://images.linespolice-cad.com/tones/abc.mp3");
      var signReq = JSON.parse(f.calls[1].body);
      assert.deepEqual(signReq, { folder: "tones", contentType: "audio/mpeg", size: 1234 });
      assert.equal(f.calls[1].url, "/api/v1/storage/upload-url");
      assert.equal(put.method, "PUT");
      assert.strictEqual(put.body, file, "audio is sent byte-for-byte");
      assert.equal(put.headers["Content-Type"], "audio/mpeg");
      assert.equal(put.headers["Cache-Control"], "public, max-age=31536000, immutable");
    });

    it("never resizes a map", async function () {
      var f = fakeFetch([
        on("GET", "/api/v1/storage/config", R2_CONFIG),
        on("POST", "/api/v1/storage/upload-url", json(200, {
          method: "PUT", uploadUrl: "https://r2.test/k", headers: {}, publicUrl: "https://images.linespolice-cad.com/community-maps/k.jpg",
        })),
        on("PUT", "https://r2.test/k", json(200, {})),
      ]);
      var map = blob("image/jpeg", 9 * 1024 * 1024);
      var url = await LPCUpload.tryR2Upload(map, { folder: "community-maps", fetch: f, apiBase: "" });
      assert.equal(url, "https://images.linespolice-cad.com/community-maps/k.jpg");
      assert.equal(JSON.parse(f.calls[1].body).size, 9 * 1024 * 1024);
      assert.strictEqual(f.calls[2].body, map);
    });

    it("falls back (returns null) when signing fails", async function () {
      var f = fakeFetch([
        on("GET", "/api/v1/storage/config", R2_CONFIG),
        on("POST", "/api/v1/storage/upload-url", json(500, {})),
      ]);
      var url = await LPCUpload.tryR2Upload(blob("audio/mpeg", 10, "a.mp3"), { folder: "tones", fetch: f, apiBase: "" });
      assert.strictEqual(url, null);
    });

    it("falls back when the bucket refuses the PUT", async function () {
      var f = fakeFetch([
        on("GET", "/api/v1/storage/config", R2_CONFIG),
        on("POST", "/api/v1/storage/upload-url", SIGNED),
        on("PUT", "r2.cloudflarestorage.com", json(403, {})),
      ]);
      var url = await LPCUpload.tryR2Upload(blob("audio/mpeg", 10, "a.mp3"), { folder: "tones", fetch: f, apiBase: "" });
      assert.strictEqual(url, null);
    });

    it("falls back on an incomplete signing response", async function () {
      var f = fakeFetch([
        on("GET", "/api/v1/storage/config", R2_CONFIG),
        on("POST", "/api/v1/storage/upload-url", json(200, { uploadUrl: "https://r2.test/x" })),
      ]);
      var url = await LPCUpload.tryR2Upload(blob("audio/mpeg", 10, "a.mp3"), { folder: "tones", fetch: f, apiBase: "" });
      assert.strictEqual(url, null);
    });

    it("re-reads the provider after a 409 (the server switched back)", async function () {
      var f = fakeFetch([
        on("GET", "/api/v1/storage/config", R2_CONFIG),
        on("POST", "/api/v1/storage/upload-url", json(409, {})),
      ]);
      var opts = { folder: "tones", fetch: f, apiBase: "" };
      await LPCUpload.tryR2Upload(blob("audio/mpeg", 10, "a.mp3"), opts);
      await LPCUpload.tryR2Upload(blob("audio/mpeg", 10, "a.mp3"), opts);
      var configCalls = f.calls.filter(function (c) {
        return c.url.indexOf("/storage/config") !== -1;
      });
      assert.equal(configCalls.length, 2, "the cached r2 answer is dropped");
    });
  });

  describe("uploadImage (the uploadToCloudinary alias)", function () {
    var saved = {};
    var KEYS = ["fetch", "API_URL", "CLOUDINARY_API_KEY", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_UPLOAD_PRESET"];
    beforeEach(function () {
      KEYS.forEach(function (k) {
        saved[k] = globalThis[k];
      });
      globalThis.API_URL = "http://api.test";
      globalThis.CLOUDINARY_API_KEY = "key123";
      globalThis.CLOUDINARY_CLOUD_NAME = "dqtwwvm7p";
      globalThis.CLOUDINARY_UPLOAD_PRESET = "ml_default";
    });
    afterEach(function () {
      KEYS.forEach(function (k) {
        globalThis[k] = saved[k];
      });
    });

    function cloudinaryRoutes(provider) {
      return [
        on("GET", "http://api.test/api/v1/storage/config", json(200, { provider: provider })),
        on("POST", "http://api.test/api/v1/generate-signature", json(200, {
          timestamp: "1700000000", signature: "sig", upload_preset: "community-maps",
        })),
        on("POST", "https://api.cloudinary.com/v1_1/dqtwwvm7p/image/upload", json(200, {
          secure_url: "https://res.cloudinary.com/dqtwwvm7p/image/upload/v1/community-maps/c1.jpg",
        })),
      ];
    }

    it("in Cloudinary mode makes exactly the original requests", async function () {
      var f = fakeFetch(cloudinaryRoutes("cloudinary"));
      globalThis.fetch = f;
      var file = blob("image/jpeg", 50);
      var url = await LPCUpload.uploadImage(file, "community-maps", "c1", "community-maps");

      assert.equal(url, "https://res.cloudinary.com/dqtwwvm7p/image/upload/v1/community-maps/c1.jpg");
      assert.deepEqual(f.calls.map(function (c) { return c.method + " " + c.url; }), [
        "GET http://api.test/api/v1/storage/config",
        "POST http://api.test/api/v1/generate-signature",
        "POST https://api.cloudinary.com/v1_1/dqtwwvm7p/image/upload",
      ]);
      assert.deepEqual(JSON.parse(f.calls[1].body), { folder: "community-maps", public_id: "c1", upload_preset: "community-maps" });

      var form = f.calls[2].body;
      assert.equal(form.get("api_key"), "key123");
      assert.equal(form.get("timestamp"), "1700000000");
      assert.equal(form.get("signature"), "sig");
      assert.equal(form.get("upload_preset"), "community-maps", "the server-echoed preset wins");
      assert.equal(form.get("folder"), "community-maps");
      assert.equal(form.get("public_id"), "c1");
      assert.ok(form.get("file"));
    });

    it("in R2 mode uploads a map to R2 and never touches Cloudinary", async function () {
      var f = fakeFetch([
        on("GET", "http://api.test/api/v1/storage/config", R2_CONFIG),
        on("POST", "http://api.test/api/v1/storage/upload-url", json(200, {
          method: "PUT", uploadUrl: "https://r2.test/m", headers: { "Content-Type": "image/jpeg" },
          publicUrl: "https://images.linespolice-cad.com/community-maps/m.jpg",
        })),
        on("PUT", "https://r2.test/m", json(200, {})),
      ]);
      globalThis.fetch = f;
      var url = await LPCUpload.uploadImage(blob("image/jpeg", 50), "community-maps", "c1", "community-maps");
      assert.equal(url, "https://images.linespolice-cad.com/community-maps/m.jpg");
      assert.ok(f.calls.every(function (c) { return c.url.indexOf("cloudinary") === -1 && c.url.indexOf("generate-signature") === -1; }));
    });

    it("falls back to Cloudinary when R2 fails, so the upload still succeeds", async function () {
      var routes = cloudinaryRoutes("r2");
      routes[0] = on("GET", "http://api.test/api/v1/storage/config", R2_CONFIG);
      routes.push(on("POST", "/api/v1/storage/upload-url", json(503, {})));
      var f = fakeFetch(routes);
      globalThis.fetch = f;
      var url = await LPCUpload.uploadImage(blob("image/jpeg", 50), "community-maps", "c1", "community-maps");
      assert.equal(url, "https://res.cloudinary.com/dqtwwvm7p/image/upload/v1/community-maps/c1.jpg");
    });

    it("still rejects when Cloudinary itself fails, as before", async function () {
      var f = fakeFetch([
        on("GET", "/api/v1/storage/config", json(200, { provider: "cloudinary" })),
        on("POST", "/api/v1/generate-signature", json(500, {})),
      ]);
      globalThis.fetch = f;
      var origError = console.error;
      console.error = function () {};
      try {
        await assert.rejects(LPCUpload.uploadImage(blob("image/jpeg", 50), "civilians"), /Failed to get signature/);
      } finally {
        console.error = origError;
      }
    });
  });

  // communities.js is a browser JSX file; pull its two helpers out by source
  // and run them, to pin that only Cloudinary URLs get transforms.
  describe("communities.js card thumbnails", function () {
    var helpers;
    before(function () {
      var src = fs.readFileSync(path.join(__dirname, "../public/js/communities.js"), "utf8");
      var start = src.indexOf("const CLOUDINARY_URL_RE");
      var end = src.indexOf("\n}\n", src.indexOf("function cloudinarySrcSet")) + 3;
      assert.ok(start > 0 && end > start, "helpers found in communities.js");
      // eslint-disable-next-line no-new-func
      helpers = new Function(src.slice(start, end) + "\nreturn { cloudinaryThumb, cloudinarySrcSet };")();
    });

    it("adds the crop to a Cloudinary URL", function () {
      var url = "https://res.cloudinary.com/dqtwwvm7p/image/upload/v1/communities/a.jpg";
      assert.equal(
        helpers.cloudinaryThumb(url, 800, "2:1"),
        "https://res.cloudinary.com/dqtwwvm7p/image/upload/c_fill,ar_2:1,w_800,f_auto,q_auto/v1/communities/a.jpg"
      );
      assert.ok(helpers.cloudinarySrcSet(url, [400, 800], "2:1").indexOf("w_400") !== -1);
    });

    it("serves an R2 URL exactly as stored, with no srcset", function () {
      var url = "https://images.linespolice-cad.com/communities/0b1c.jpg";
      assert.equal(helpers.cloudinaryThumb(url, 800, "2:1"), url);
      assert.strictEqual(helpers.cloudinarySrcSet(url, [400, 800], "2:1"), undefined);
    });

    it("does not treat a URL merely mentioning Cloudinary as one", function () {
      var url = "https://images.linespolice-cad.com/x.jpg?from=res.cloudinary.com/image/upload/";
      assert.equal(helpers.cloudinaryThumb(url, 800, "2:1"), url);
    });
  });
});

// ---------------------------------------------------------------------------
// Upload-path fixes (feature/r2-upload-fixes)
// ---------------------------------------------------------------------------
var vm = require("vm");

describe("upload path fixes", function () {
  function src(rel) {
    return fs.readFileSync(path.join(__dirname, "..", rel), "utf8");
  }

  describe("map compressor 25 MP cap (image-compress.js)", function () {
    var IC;
    before(function () {
      var sandbox = { window: {}, document: {}, URL: {}, Image: function () {} };
      vm.createContext(sandbox);
      vm.runInContext(src("public/js/image-compress.js"), sandbox);
      IC = sandbox.window.ImageCompress;
    });

    it("matches the Cloudinary plan's image_max_px", function () {
      assert.equal(IC.MAX_PIXELS, 25000000);
    });

    it("leaves maps that fit alone", function () {
      assert.equal(IC.maxLongestForPixels(5000, 5000), 5000);
      assert.equal(IC.maxLongestForPixels(8192, 3000), 8192);
    });

    it("brings larger maps down to fit, keeping the aspect ratio", function () {
      [[8192, 8192], [8192, 4608], [4608, 8192], [12000, 9000]].forEach(function (wh) {
        var w = wh[0], h = wh[1];
        var longest = IC.maxLongestForPixels(w, h);
        var r = longest / Math.max(w, h);
        var area = Math.round(w * r) * Math.round(h * r);
        assert.ok(area <= 25000000, w + "x" + h + " -> " + area);
        assert.ok(area > 25000000 * 0.995, w + "x" + h + " keeps as much as fits");
      });
    });

    it("is applied to the working size and to the pass-through", function () {
      var s = src("public/js/image-compress.js");
      assert.ok(s.indexOf("var maxDim = Math.min(opts.maxDimension, sourceLongest, pixelCapLongest);") !== -1);
      assert.ok(s.indexOf("sourceLongest <= pixelCapLongest;") !== -1);
    });
  });

  describe("a Cloudinary response without a URL is a failure", function () {
    var saved = {};
    var KEYS = ["fetch", "API_URL", "CLOUDINARY_CLOUD_NAME"];
    beforeEach(function () {
      KEYS.forEach(function (k) { saved[k] = globalThis[k]; });
      globalThis.API_URL = "http://api.test";
      globalThis.CLOUDINARY_CLOUD_NAME = "dqtwwvm7p";
      LPCUpload.resetConfigCache();
    });
    afterEach(function () {
      KEYS.forEach(function (k) { globalThis[k] = saved[k]; });
    });

    [
      ["200 with no secure_url", json(200, {})],
      ["a non-2xx with no error object", json(502, { secure_url: "https://res.cloudinary.com/x.jpg" })],
    ].forEach(function (c) {
      it("rejects on " + c[0] + " instead of returning undefined", async function () {
        globalThis.fetch = fakeFetch([
          on("GET", "/api/v1/storage/config", json(200, { provider: "cloudinary" })),
          on("POST", "/api/v1/generate-signature", json(200, { timestamp: "1", signature: "s", upload_preset: "ml_default" })),
          on("POST", "api.cloudinary.com", c[1]),
        ]);
        var origError = console.error;
        console.error = function () {};
        try {
          await assert.rejects(LPCUpload.uploadImage(blob("image/jpeg", 10), "civilians"), /Upload failed/);
        } finally {
          console.error = origError;
        }
      });
    });
  });

  describe("community create waits for its banner (communities.js)", function () {
    var s;
    before(function () { s = src("public/js/communities.js"); });

    it("will not submit while the banner placeholder is set", function () {
      var at = s.indexOf("const handleSubmit = async () => {");
      var guard = s.indexOf("if (formData.imageLink === 'uploading...') return;", at);
      assert.ok(at > 0 && guard > at && guard - at < 400, "guard is the first thing handleSubmit does");
    });

    it("disables the Create button while it uploads", function () {
      assert.ok(s.indexOf("disabled={isLoading || !canCreate || formData.imageLink === 'uploading...'}") !== -1);
    });
  });

  describe("photo inputs can retry the same file", function () {
    it("dd-vehicles, dd-firearms and dd-civilians clear the input on every pick", function () {
      ["public/js/dd-vehicles.js", "public/js/dd-firearms.js", "public/js/dd-civilians.js"].forEach(function (rel) {
        var s = src(rel);
        var picks = s.match(/var file = e\.target\.files && e\.target\.files\[0\];/g) || [];
        var resets = s.match(/var file = e\.target\.files && e\.target\.files\[0\];\s*\/\/[^\n]*\n\s*e\.target\.value = '';/g) || [];
        assert.ok(picks.length >= 2, rel);
        assert.equal(resets.length, picks.length, rel);
      });
    });
  });

  describe("account panel loads the helper it calls (account-management.ejs)", function () {
    var s;
    before(function () { s = src("views/account-management.ejs"); });

    it("sets the Cloudinary settings when the page did not", function () {
      ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_UPLOAD_PRESET"].forEach(function (k) {
        assert.ok(s.indexOf("window." + k + " = window." + k + " || '<%= process.env." + k + " || \"\" %>';") !== -1, k);
      });
    });

    it("loads cloudinary-upload.js when it is not already on the page", function () {
      assert.ok(/if \(!window\.LPCUpload\) \{[\s\S]{0,200}\/static\/js\/cloudinary-upload\.js/.test(s));
    });

    it("stops the progress timer when the upload fails", function () {
      assert.ok(/catch \(error\) \{\s*clearInterval\(progressInterval\);\s*console\.error\('Upload error:'/.test(s));
    });

    it("is included by dashboards that do not load the helper themselves", function () {
      // The reason the panel has to load it: if one of these ever starts
      // loading it directly this still holds, the guard just skips.
      var hosts = ["police-dashboard", "dispatch-dashboard", "ems-dashboard", "community-dashboard", "departments", "communities-owned"];
      hosts.forEach(function (v) {
        assert.ok(src("views/" + v + ".ejs").indexOf("include account-management") !== -1, v);
      });
    });
  });
});
