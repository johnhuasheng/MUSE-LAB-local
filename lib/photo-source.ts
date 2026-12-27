export type PhotoSource = { url: string; name: string };
export type PhotoSourceState = { photo: PhotoSource | null; reading: boolean; error: string | null };
export const EMPTY_PHOTO_SOURCE: PhotoSourceState = { photo: null, reading: false, error: null };

type PhotoSourceDependencies = {
  decode: (file: File) => Promise<void>;
  createUrl: (file: File) => string;
  revokeUrl: (url: string) => void;
  onChange: (state: PhotoSourceState) => void;
};

/** A replacement is committed only after it decodes. Failed or superseded
 * reads leave the current photo and the caller's approved plan untouched. */
export function createPhotoSource(deps: PhotoSourceDependencies) {
  let state = EMPTY_PHOTO_SOURCE;
  let revision = 0;
  let active = true;
  function publish(next: PhotoSourceState) { state = next; if (active) deps.onChange(next); }
  function cancelRead() { revision++; publish({ ...state, reading: false, error: null }); }
  function clear() {
    revision++;
    if (state.photo) deps.revokeUrl(state.photo.url);
    publish(EMPTY_PHOTO_SOURCE);
  }
  return {
    activate() { active = true; },
    dispose() { active = false; clear(); },
    clear,
    cancelRead,
    dismissError() { publish({ ...state, error: null }); },
    async select(file: File | undefined, accepted: () => void) {
      if (!file || !active) return;
      const ticket = ++revision;
      const current = () => active && ticket === revision;
      const metadataError = !file.type.startsWith('image/')
        ? '请选择 JPG、PNG、WEBP 或手机相册中的图片。'
        : file.size > 18 * 1024 * 1024 ? '这张照片超过 18 MB，请换一张体积更小的照片。' : null;
      if (metadataError) { publish({ ...state, reading: false, error: metadataError }); return; }
      publish({ ...state, reading: true, error: null });
      try {
        await deps.decode(file);
        if (!current()) return;
        const photo = { url: deps.createUrl(file), name: file.name || 'muse-lab-original.jpg' };
        const previous = state.photo;
        accepted();
        publish({ photo, reading: false, error: null });
        if (previous) deps.revokeUrl(previous.url);
      } catch {
        if (current()) publish({ ...state, reading: false, error: '照片无法读取，请使用完整的 JPG、PNG 或 WEBP 图片重新选择。' });
      }
    },
  };
}
