import { test, expect, type Page, type Route } from '@playwright/test';
import { communityDetailsUrl } from '../../helpers/test-urls';

/**
 * Image storage: Cloudinary (the default) and Cloudflare R2, chosen by the API.
 *
 * The helper (public/js/cloudinary-upload.js) is exercised in a real browser
 * on a page that loads it, so the canvas resize to 800px wide (what
 * Cloudinary's ml_default preset does) runs for real.
 *
 * The provider is stubbed per test with page.route. The storage calls are
 * pointed at the page's own origin so the stubs need no CORS. The last group
 * talks to the real API container instead, to pin that the deployed default
 * is Cloudinary and that R2 signing is refused while it is.
 */

type Captured = { url: string; method: string; headers: Record<string, string>; body: Buffer | null };

const R2_PUBLIC = 'https://images.linespolice-cad.com/civilians/0b1c2d3e.jpg';
const CLOUDINARY_URL = 'https://res.cloudinary.com/dqtwwvm7p/image/upload/v1/civilians/test.jpg';

async function openHelperPage(page: Page) {
  const res = await page.goto(communityDetailsUrl());
  await expect(page).not.toHaveURL(/\/login/);
  expect(res?.status()).not.toBe(500);
  await page.waitForFunction(() => Boolean((window as unknown as { LPCUpload?: unknown }).LPCUpload));
}

/**
 * Stubs every storage endpoint, records what reached each one, and points the
 * helper at the page's origin.
 */
async function stubStorage(
  page: Page,
  opts: { provider: 'r2' | 'cloudinary' | 'error'; putStatus?: number },
) {
  const seen = {
    config: 0,
    signReqs: [] as Array<{ folder: string; contentType: string; size: number }>,
    puts: [] as Captured[],
    cloudinarySignatures: 0,
    cloudinaryUploads: [] as Captured[],
  };
  const origin = new URL(page.url()).origin;

  await page.route(`${origin}/api/v1/storage/config`, (route: Route) => {
    seen.config += 1;
    if (opts.provider === 'error') return route.fulfill({ status: 500, body: 'boom' });
    return route.fulfill({
      json: {
        provider: opts.provider,
        publicBaseUrl: 'https://images.linespolice-cad.com',
        imageMaxWidth: 800,
        maxBytes: { image: 5242880, map: 15728640, audio: 2097152 },
      },
    });
  });

  await page.route(`${origin}/api/v1/storage/upload-url`, (route: Route) => {
    const body = route.request().postDataJSON();
    seen.signReqs.push(body);
    const ext = body.contentType === 'image/png' ? 'png' : body.contentType.startsWith('audio/') ? 'mp3' : 'jpg';
    return route.fulfill({
      json: {
        provider: 'r2',
        method: 'PUT',
        // Same origin, standing in for <account>.r2.cloudflarestorage.com.
        uploadUrl: `${origin}/__r2-put/${body.folder}/0b1c2d3e.${ext}?X-Amz-Signature=x`,
        headers: { 'Content-Type': body.contentType, 'Cache-Control': 'public, max-age=31536000, immutable' },
        key: `${body.folder}/0b1c2d3e.${ext}`,
        publicUrl: `https://images.linespolice-cad.com/${body.folder}/0b1c2d3e.${ext}`,
      },
    });
  });

  await page.route(`${origin}/__r2-put/**`, (route: Route) => {
    const req = route.request();
    seen.puts.push({ url: req.url(), method: req.method(), headers: req.headers(), body: req.postDataBuffer() });
    return route.fulfill({ status: opts.putStatus ?? 200, body: '' });
  });

  await page.route(`${origin}/api/v1/generate-signature`, (route: Route) => {
    seen.cloudinarySignatures += 1;
    return route.fulfill({ json: { timestamp: '1700000000', signature: 'sig', upload_preset: 'ml_default' } });
  });

  await page.route('https://api.cloudinary.com/**', (route: Route) => {
    const req = route.request();
    seen.cloudinaryUploads.push({ url: req.url(), method: req.method(), headers: req.headers(), body: req.postDataBuffer() });
    return route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: { secure_url: CLOUDINARY_URL },
    });
  });

  await page.evaluate((o) => {
    const w = window as unknown as { API_URL: string; LPCUpload: { resetConfigCache(): void } };
    w.API_URL = o;
    w.LPCUpload.resetConfigCache();
  }, origin);

  return seen;
}

/** Builds an image File of the given size in the page and uploads it. */
async function uploadGenerated(
  page: Page,
  args: { width: number; height: number; type: string; folder: string; preset?: string },
): Promise<string> {
  return page.evaluate(async (a) => {
    const canvas = document.createElement('canvas');
    canvas.width = a.width;
    canvas.height = a.height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#3a7';
    ctx.fillRect(0, 0, a.width, a.height);
    ctx.fillStyle = '#c33';
    ctx.fillRect(0, 0, a.width / 2, a.height / 2);
    const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), a.type, 0.9));
    const file = new File([blob], 'upload.' + a.type.split('/')[1], { type: blob.type });
    const w = window as unknown as {
      uploadToCloudinary(f: File, folder: string, publicId?: string, preset?: string): Promise<string>;
    };
    return w.uploadToCloudinary(file, a.folder, undefined, a.preset);
  }, args);
}

/** Decodes bytes in the page and returns their pixel size. */
async function imageSize(page: Page, bytes: Buffer, type: string) {
  return page.evaluate(
    async ({ b64, t }) => {
      const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bmp = await createImageBitmap(new Blob([bin], { type: t }));
      return { width: bmp.width, height: bmp.height };
    },
    { b64: bytes.toString('base64'), t: type },
  );
}

test.describe('Image storage: Cloudinary mode (the default)', { tag: '@auth' }, () => {
  test('uploads to Cloudinary exactly as before and never asks for an R2 URL', async ({ page }) => {
    await openHelperPage(page);
    const seen = await stubStorage(page, { provider: 'cloudinary' });

    const url = await uploadGenerated(page, { width: 1600, height: 900, type: 'image/jpeg', folder: 'civilians' });

    expect(url).toBe(CLOUDINARY_URL);
    expect(seen.config).toBe(1);
    expect(seen.signReqs).toHaveLength(0);
    expect(seen.puts).toHaveLength(0);
    expect(seen.cloudinarySignatures).toBe(1);
    expect(seen.cloudinaryUploads).toHaveLength(1);
    expect(seen.cloudinaryUploads[0].url).toContain('/image/upload');
    // The original file goes to Cloudinary untouched; its preset does the resize.
    expect(seen.cloudinaryUploads[0].body?.toString('latin1')).toContain('name="folder"');
  });

  test('a failing storage-config call means Cloudinary, not a failed upload', async ({ page }) => {
    await openHelperPage(page);
    const seen = await stubStorage(page, { provider: 'error' });

    const url = await uploadGenerated(page, { width: 300, height: 300, type: 'image/jpeg', folder: 'civilians' });

    expect(url).toBe(CLOUDINARY_URL);
    expect(seen.signReqs).toHaveLength(0);
  });
});

test.describe('Image storage: R2 mode', { tag: '@auth' }, () => {
  test('scales a wide image to 800px wide and PUTs it with the signed headers', async ({ page }) => {
    await openHelperPage(page);
    const seen = await stubStorage(page, { provider: 'r2' });

    const url = await uploadGenerated(page, { width: 1600, height: 900, type: 'image/jpeg', folder: 'civilians' });

    expect(url).toBe(R2_PUBLIC);
    expect(seen.cloudinaryUploads).toHaveLength(0);
    expect(seen.cloudinarySignatures).toBe(0);

    expect(seen.signReqs).toHaveLength(1);
    expect(seen.signReqs[0].folder).toBe('civilians');
    expect(seen.signReqs[0].contentType).toBe('image/jpeg');

    expect(seen.puts).toHaveLength(1);
    const put = seen.puts[0];
    expect(put.method).toBe('PUT');
    expect(put.headers['content-type']).toBe('image/jpeg');
    expect(put.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    // The size that was signed is the size that was sent.
    expect(put.body?.length).toBe(seen.signReqs[0].size);

    const size = await imageSize(page, put.body!, 'image/jpeg');
    expect(size).toEqual({ width: 800, height: 450 });
  });

  test('never upscales a small image, and keeps PNG as PNG', async ({ page }) => {
    await openHelperPage(page);
    const seen = await stubStorage(page, { provider: 'r2' });

    await uploadGenerated(page, { width: 400, height: 300, type: 'image/png', folder: 'events' });

    expect(seen.signReqs[0].contentType).toBe('image/png');
    const size = await imageSize(page, seen.puts[0].body!, 'image/png');
    expect(size).toEqual({ width: 400, height: 300 });
  });

  test('keeps a community map at full resolution', async ({ page }) => {
    await openHelperPage(page);
    const seen = await stubStorage(page, { provider: 'r2' });

    await uploadGenerated(page, {
      width: 3000,
      height: 2000,
      type: 'image/jpeg',
      folder: 'community-maps',
      preset: 'community-maps',
    });

    expect(seen.signReqs[0].folder).toBe('community-maps');
    const size = await imageSize(page, seen.puts[0].body!, 'image/jpeg');
    expect(size).toEqual({ width: 3000, height: 2000 });
  });

  test('uploads a tone byte-for-byte, typed from its extension', async ({ page }) => {
    await openHelperPage(page);
    const seen = await stubStorage(page, { provider: 'r2' });

    const url = await page.evaluate(async () => {
      const bytes = new Uint8Array(4096).map((_, i) => i % 251);
      const file = new File([bytes], 'siren.mp3', { type: '' });
      const w = window as unknown as {
        LPCUpload: { tryR2Upload(f: File, o: { folder: string; kind: string }): Promise<string | null> };
      };
      return w.LPCUpload.tryR2Upload(file, { folder: 'tones', kind: 'audio' });
    });

    expect(url).toBe('https://images.linespolice-cad.com/tones/0b1c2d3e.mp3');
    expect(seen.signReqs[0]).toEqual({ folder: 'tones', contentType: 'audio/mpeg', size: 4096 });
    expect(seen.puts[0].body?.length).toBe(4096);
    expect(seen.puts[0].body?.[250]).toBe(250);
  });

  test('falls back to Cloudinary when the bucket refuses the upload', async ({ page }) => {
    await openHelperPage(page);
    const seen = await stubStorage(page, { provider: 'r2', putStatus: 403 });

    const url = await uploadGenerated(page, { width: 1200, height: 800, type: 'image/jpeg', folder: 'vehicles' });

    expect(seen.puts).toHaveLength(1);
    expect(url).toBe(CLOUDINARY_URL);
    expect(seen.cloudinaryUploads).toHaveLength(1);
  });
});

test.describe('Image storage: the real API', { tag: '@auth' }, () => {
  test('the website proxy reports Cloudinary by default, with the R2 limits shape', async ({ page }) => {
    await openHelperPage(page);
    const res = await page.request.get('/api/v1/storage/config');
    expect(res.ok()).toBe(true);
    const body = await res.json();
    expect(body.provider).toBe('cloudinary');
    expect(body.imageMaxWidth).toBe(800);
    expect(body.maxBytes.map).toBeGreaterThan(body.maxBytes.image);
  });

  test('the API refuses to sign an R2 upload while the flag is at its default', async ({ page }) => {
    await openHelperPage(page);
    const result = await page.evaluate(async () => {
      const api = (window as unknown as { API_URL: string }).API_URL;
      const cfg = await fetch(api + '/api/v1/storage/config').then((r) => r.json());
      const sign = await fetch(api + '/api/v1/storage/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder: 'civilians', contentType: 'image/jpeg', size: 1000 }),
      });
      return { provider: cfg.provider, signStatus: sign.status };
    });
    expect(result.provider).toBe('cloudinary');
    expect(result.signStatus).toBe(409);
  });
});

test.describe('Upload path fixes', { tag: '@auth' }, () => {
  test('the account panel on a legacy dashboard has the upload helper it calls', async ({ page }) => {
    // account-management.ejs is included by dashboards that never loaded
    // cloudinary-upload.js, so its profile-picture upload always failed with
    // "uploadToCloudinary is not a function".
    await page.goto('/police-dashboard');
    await expect(page).not.toHaveURL(/\/login/);
    await page.waitForFunction(
      () => {
        const w = window as unknown as { uploadToCloudinary?: unknown; LPCUpload?: unknown };
        return typeof w.uploadToCloudinary === 'function' && Boolean(w.LPCUpload);
      },
      undefined,
      { timeout: 10_000 },
    );
  });

  test('a map over 25 megapixels is brought down to fit, keeping its shape', async ({ page }) => {
    await page.goto(`${communityDetailsUrl()}/map`);
    await expect(page).not.toHaveURL(/\/login/);
    const out = await page.evaluate(async () => {
      const w = 6000;
      const h = 6000;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#2a6';
      ctx.fillRect(0, 0, w, h);
      const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), 'image/png'));
      const IC = (window as unknown as {
        ImageCompress: {
          QUALITY_PRESETS: Record<string, { quality: number; maxDimension: number; maxBytes: number }>;
          compressImage(f: File, o: object): Promise<{ width: number; height: number }>;
        };
      }).ImageCompress;
      const p = IC.QUALITY_PRESETS.high;
      const r = await IC.compressImage(new File([blob], 'm.png', { type: 'image/png' }), {
        quality: p.quality,
        maxDimension: p.maxDimension,
        maxBytes: p.maxBytes,
      });
      return { width: r.width, height: r.height };
    });
    // 36 MP in; Cloudinary refuses anything over 25 MP on this plan.
    expect(out).toEqual({ width: 5000, height: 5000 });
  });
});
