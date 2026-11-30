/**
 * Image and media upload helper.
 *
 * Uploads go wherever the API says (GET /api/v1/storage/config), asked before
 * every upload so a server-side flip reaches every open page without a deploy:
 *
 *   cloudinary  the original signed upload, byte-for-byte what this file did
 *               before R2 existed. Still the default.
 *   r2          the API signs one direct PUT to Cloudflare R2 for a key, type
 *               and exact size it chose; the browser sends the bytes there.
 *
 * Anything going wrong on the R2 path (the config call, the signing call, the
 * PUT itself) falls back to Cloudinary, which stays writable for the whole
 * migration. A broken R2 setup can therefore never stop someone uploading; it
 * shows up as a console warning and a res.cloudinary.com URL instead.
 *
 * Cloudinary's ml_default preset scales every non-map upload to 800px wide
 * (c_scale,w_800 + q_auto). R2 stores bytes exactly as sent, so the R2 path
 * does the equivalent here first: downscale to 800px wide, never up. Community
 * maps keep full resolution on both paths, as before.
 *
 * Loaded as a plain <script> by the EJS pages (window.uploadToCloudinary and
 * window.LPCUpload), imported by the Next pages via lib/storageUpload.ts, and
 * required by the mocha tests in test/storage-upload.test.js.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined' && root === window) {
    window.LPCUpload = api;
    // Every existing caller uses this name. It now picks the storage itself.
    window.uploadToCloudinary = api.uploadImage;
  }
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  var DEFAULT_API_URL = 'https://police-cad-app-api-bc6d659b60b3.herokuapp.com';
  var PROVIDER_R2 = 'r2';
  var PROVIDER_CLOUDINARY = 'cloudinary';
  var DEFAULT_IMAGE_MAX_WIDTH = 800;
  // Close to Cloudinary's q_auto default for photos.
  var JPEG_QUALITY = 0.85;
  // Long enough to cover a burst of uploads on one form, short enough that a
  // flip on the server reaches an open page within a minute.
  var CONFIG_TTL_MS = 60 * 1000;

  var MAP_FOLDER = 'community-maps';
  var MAP_PRESET = 'community-maps';
  var TONES_FOLDER = 'tones';

  var CLOUDINARY_URL_RE = /^https?:\/\/res\.cloudinary\.com\//i;

  // Types the API accepts for ordinary images. Anything else the browser can
  // decode (HEIC on Safari, BMP, AVIF) is converted to JPEG before upload.
  var IMAGE_OUTPUT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

  var AUDIO_TYPES_BY_EXT = { mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg' };

  var cachedConfig = null;
  var cachedAt = 0;

  function warn() {
    if (root.console && typeof root.console.warn === 'function') {
      root.console.warn.apply(root.console, arguments);
    }
  }

  function apiBase(opts) {
    if (opts && typeof opts.apiBase === 'string') return opts.apiBase;
    return root.API_URL || DEFAULT_API_URL;
  }

  function fetchFn(opts) {
    return (opts && opts.fetch) || root.fetch.bind(root);
  }

  /** True for any URL served by Cloudinary, the only host transforms apply to. */
  function isCloudinaryUrl(url) {
    return typeof url === 'string' && CLOUDINARY_URL_RE.test(url);
  }

  /** What a folder holds, which decides the size limit and whether to resize. */
  function folderKind(folder, uploadPreset) {
    if (folder === MAP_FOLDER || uploadPreset === MAP_PRESET) return 'map';
    if (folder === TONES_FOLDER) return 'audio';
    return 'image';
  }

  /** Clears the cached storage decision. Tests only. */
  function resetConfigCache() {
    cachedConfig = null;
    cachedAt = 0;
  }

  /**
   * Where to upload. Never throws: anything other than an explicit "r2" from
   * the API means Cloudinary, which is what this page did before.
   */
  async function getStorageConfig(opts) {
    var now = Date.now();
    if (cachedConfig && now - cachedAt < CONFIG_TTL_MS) return cachedConfig;

    var config = { provider: PROVIDER_CLOUDINARY };
    try {
      var res = await fetchFn(opts)(apiBase(opts) + '/api/v1/storage/config', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (res.ok) {
        var body = await res.json();
        if (body && body.provider === PROVIDER_R2) {
          config = {
            provider: PROVIDER_R2,
            imageMaxWidth: Number(body.imageMaxWidth) > 0 ? Number(body.imageMaxWidth) : DEFAULT_IMAGE_MAX_WIDTH,
            maxBytes: body.maxBytes || {},
          };
        }
      }
    } catch (e) {
      // An API without the endpoint (an old deploy) or a network blip: keep
      // using Cloudinary rather than failing the upload.
    }
    cachedConfig = config;
    cachedAt = now;
    return config;
  }

  /**
   * How to prepare an image of this size and type for R2. Pure, so it can be
   * tested without a canvas.
   *
   *   - wider than maxWidth: scale to maxWidth, keeping the aspect ratio
   *     (Cloudinary's c_scale,w_800). Never upscale.
   *   - JPEG: always re-encode, which drops EXIF metadata such as GPS. The
   *     ml_default transformation re-encoded every upload, so Cloudinary never
   *     served the original metadata either.
   *   - GIF: sent as is, because a canvas would keep only the first frame.
   *   - PNG or WebP that already fit: sent as is.
   *   - anything else: converted to JPEG.
   */
  function planImage(info, maxWidth) {
    maxWidth = maxWidth > 0 ? maxWidth : DEFAULT_IMAGE_MAX_WIDTH;
    var type = String(info.type || '').toLowerCase();
    if (type === 'image/jpg') type = 'image/jpeg';
    var width = info.width || 0;
    var height = info.height || 0;

    if (type === 'image/gif') {
      return { reencode: false, width: width, height: height, outputType: type };
    }

    var tooWide = width > maxWidth;
    var targetWidth = tooWide ? maxWidth : width;
    var targetHeight = tooWide && width > 0 ? Math.max(1, Math.round((height * maxWidth) / width)) : height;

    var outputType = type === 'image/png' || type === 'image/webp' ? type : 'image/jpeg';
    var reencode = tooWide || type !== outputType || outputType === 'image/jpeg';

    return { reencode: reencode, width: targetWidth, height: targetHeight, outputType: outputType };
  }

  function decodeImage(file) {
    if (typeof root.createImageBitmap === 'function') {
      return root.createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () {
        return decodeWithImageElement(file);
      });
    }
    return decodeWithImageElement(file);
  }

  function decodeWithImageElement(file) {
    return new Promise(function (resolve, reject) {
      var url = root.URL.createObjectURL(file);
      var img = new root.Image();
      img.onload = function () {
        root.URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        root.URL.revokeObjectURL(url);
        reject(new Error('Could not read the image'));
      };
      img.src = url;
    });
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode the image'));
      }, type, quality);
    });
  }

  /**
   * Applies planImage in the browser. Returns the Blob to upload, whose
   * .type is one the API accepts.
   */
  async function prepareImage(file, maxWidth) {
    var source = await decodeImage(file);
    var info = {
      type: file.type,
      width: source.naturalWidth || source.width,
      height: source.naturalHeight || source.height,
    };
    var plan = planImage(info, maxWidth);
    if (!plan.reencode) {
      if (source.close) source.close();
      return file;
    }

    var canvas = root.document.createElement('canvas');
    canvas.width = plan.width;
    canvas.height = plan.height;
    var ctx = canvas.getContext('2d');
    if (plan.outputType === 'image/jpeg') {
      // JPEG has no alpha: paint transparent areas white rather than black.
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, plan.width, plan.height);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, plan.width, plan.height);
    if (source.close) source.close();

    var blob = await canvasToBlob(canvas, plan.outputType, JPEG_QUALITY);
    // A browser that cannot encode WebP silently returns PNG. Accept anything
    // the API takes; otherwise fall back to JPEG.
    if (IMAGE_OUTPUT_TYPES.indexOf(blob.type) === -1) {
      blob = await canvasToBlob(canvas, 'image/jpeg', JPEG_QUALITY);
    }
    return blob;
  }

  /** The Content-Type to declare. Audio pickers often leave file.type empty. */
  function contentTypeFor(file, kind) {
    var type = String((file && file.type) || '').toLowerCase();
    if (kind === 'audio' && (!type || type.indexOf('audio/') !== 0)) {
      var match = /\.([a-z0-9]+)$/i.exec((file && file.name) || '');
      var byExt = match && AUDIO_TYPES_BY_EXT[match[1].toLowerCase()];
      if (byExt) return byExt;
    }
    return type;
  }

  /**
   * Signs and performs one direct upload to R2. Throws on any failure; the
   * caller decides whether to fall back.
   */
  async function putToR2(blob, folder, kind, opts) {
    var doFetch = fetchFn(opts);
    var sigRes = await doFetch(apiBase(opts) + '/api/v1/storage/upload-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: folder, contentType: contentTypeFor(blob, kind), size: blob.size }),
    });
    if (!sigRes.ok) {
      // 409 means the server switched back to Cloudinary since we asked.
      if (sigRes.status === 409) resetConfigCache();
      throw new Error('Could not get an upload URL (' + sigRes.status + ')');
    }
    var signed = await sigRes.json();
    if (!signed || !signed.uploadUrl || !signed.publicUrl) {
      throw new Error('The upload URL response was incomplete');
    }

    var putRes = await doFetch(signed.uploadUrl, {
      method: signed.method || 'PUT',
      headers: signed.headers || {},
      body: blob,
    });
    if (!putRes.ok) {
      throw new Error('The upload was refused (' + putRes.status + ')');
    }
    return signed.publicUrl;
  }

  /**
   * Uploads to R2 if that is where uploads go right now, and returns the
   * stored URL. Returns null when the answer is Cloudinary, or when the R2
   * attempt failed, so the caller runs its Cloudinary upload instead.
   *
   * opts.folder   required; must be one the API knows.
   * opts.kind     'image' | 'map' | 'audio' (derived from the folder if absent).
   */
  async function tryR2Upload(file, opts) {
    opts = opts || {};
    var config = await getStorageConfig(opts);
    if (config.provider !== PROVIDER_R2) return null;

    var kind = opts.kind || folderKind(opts.folder, opts.uploadPreset);
    try {
      var body = kind === 'image' ? await prepareImage(file, config.imageMaxWidth) : file;
      return await putToR2(body, opts.folder, kind, opts);
    } catch (e) {
      warn('[upload] R2 upload failed; using Cloudinary instead.', e);
      return null;
    }
  }

  /**
   * The original Cloudinary signed upload. Unchanged in behaviour: same
   * signature request, same form fields, same endpoint.
   */
  async function uploadToCloudinaryDirect(file, folder, publicId, uploadPreset, opts) {
    var doFetch = fetchFn(opts);
    var signatureResponse = await doFetch(apiBase(opts) + '/api/v1/generate-signature', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign(
        {},
        folder ? { folder: folder } : {},
        publicId ? { public_id: publicId } : {},
        uploadPreset ? { upload_preset: uploadPreset } : {}
      )),
    });
    if (!signatureResponse.ok) {
      throw new Error('Failed to get signature from server');
    }

    var sigData = await signatureResponse.json();
    // Trust the server's echoed preset over any page-global default: the
    // signature is only valid for the exact preset that was signed.
    var signedPreset = sigData.upload_preset || uploadPreset || root.CLOUDINARY_UPLOAD_PRESET || '';

    var formData = new root.FormData();
    formData.append('file', file);
    formData.append('api_key', root.CLOUDINARY_API_KEY || '');
    formData.append('timestamp', sigData.timestamp);
    formData.append('signature', sigData.signature);
    formData.append('upload_preset', signedPreset);
    if (folder) formData.append('folder', folder);
    if (publicId) formData.append('public_id', publicId);

    var cloudinaryResponse = await doFetch(
      'https://api.cloudinary.com/v1_1/' + (root.CLOUDINARY_CLOUD_NAME || '') + '/image/upload',
      { method: 'POST', body: formData }
    );
    var result = await cloudinaryResponse.json();
    if (result.error) {
      throw new Error(result.error.message || 'Upload failed');
    }
    // Never hand back undefined as if it were a URL: callers store whatever
    // this returns.
    if (!cloudinaryResponse.ok || !result.secure_url) {
      throw new Error('Upload failed (' + cloudinaryResponse.status + ')');
    }
    return result.secure_url;
  }

  /**
   * Upload an image and return its URL. Same signature as the old
   * uploadToCloudinary, which is now an alias for this.
   *
   * @param {File|Blob} file
   * @param {string} folder         storage folder, e.g. 'civilians'
   * @param {string} [publicId]     Cloudinary only; R2 keys are always random
   * @param {string} [uploadPreset] Cloudinary preset; 'community-maps' keeps
   *                                full resolution on both providers
   */
  async function uploadImage(file, folder, publicId, uploadPreset) {
    try {
      var r2Url = await tryR2Upload(file, { folder: folder, uploadPreset: uploadPreset });
      if (r2Url) return r2Url;
      return await uploadToCloudinaryDirect(file, folder, publicId, uploadPreset);
    } catch (error) {
      if (root.console) root.console.error('Cloudinary upload error:', error);
      throw error;
    }
  }

  return {
    PROVIDER_R2: PROVIDER_R2,
    PROVIDER_CLOUDINARY: PROVIDER_CLOUDINARY,
    isCloudinaryUrl: isCloudinaryUrl,
    folderKind: folderKind,
    planImage: planImage,
    contentTypeFor: contentTypeFor,
    getStorageConfig: getStorageConfig,
    resetConfigCache: resetConfigCache,
    prepareImage: prepareImage,
    tryR2Upload: tryR2Upload,
    uploadImage: uploadImage,
  };
});
