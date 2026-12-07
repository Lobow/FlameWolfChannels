import { TranslationKey } from '../../core/i18n/translations';

/** Error whose message is a translation key, shown by the caller in the UI language. */
export class AvatarImageError extends Error {
  constructor(readonly key: TranslationKey) {
    super(key);
  }
}

/** Side, in pixels, of the stored account picture (the backend accepts up to 512). */
export const AVATAR_SIZE = 256;
/** Biggest file accepted from the picker, before scaling. */
export const AVATAR_MAX_FILE_BYTES = 10 * 1024 * 1024;
export const AVATAR_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/bmp';

/**
 * Turns a picked image file into the stored picture: center-cropped to a
 * square, scaled to AVATAR_SIZE and encoded as a PNG data URL. Throws an
 * AvatarImageError when the file can't be used.
 */
export async function toAvatarPng(file: File): Promise<string> {
  if (!AVATAR_ACCEPT.split(',').includes(file.type)) {
    throw new AvatarImageError('avatar.badType');
  }
  if (file.size > AVATAR_MAX_FILE_BYTES) {
    throw new AvatarImageError('avatar.tooBig');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new AvatarImageError('avatar.unreadable');
  }
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = (bitmap.width - side) / 2;
    const sy = (bitmap.height - side) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = AVATAR_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new AvatarImageError('avatar.processFailed');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
    return canvas.toDataURL('image/png');
  } finally {
    bitmap.close();
  }
}
