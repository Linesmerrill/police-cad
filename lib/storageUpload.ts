// R2 uploads for the Next pages.
//
// The logic lives in one place, public/js/cloudinary-upload.js, which the EJS
// pages load as a script. Importing it here keeps the Next pages on exactly
// the same rules (when to use R2, the 800px resize, the fall back to
// Cloudinary) instead of a second copy that could drift.
//
// The Next pages talk to same-origin Express routes, so apiBase is "": the
// storage config and upload-url calls go to /api/v1/storage/* on this server,
// which forwards them to the API.
//
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore -- plain JS module, no type declarations
import LPCUploadModule from '../public/js/cloudinary-upload.js';

type StorageFolder =
  | 'feature-requests'
  | 'content-creators'
  | 'profile-pictures';

interface LPCUploadApi {
  tryR2Upload(
    file: Blob,
    opts: { folder: string; kind?: 'image' | 'map' | 'audio'; apiBase?: string },
  ): Promise<string | null>;
}

const LPCUpload = LPCUploadModule as LPCUploadApi;

/**
 * Uploads to R2 when the API says uploads go there, and returns the stored
 * URL. Returns null when they go to Cloudinary, or when the R2 attempt failed;
 * the caller then runs its existing Cloudinary upload unchanged.
 */
export function tryR2Upload(file: File, folder: StorageFolder): Promise<string | null> {
  return LPCUpload.tryR2Upload(file, { folder, apiBase: '' });
}
