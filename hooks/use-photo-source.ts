'use client';
import { useEffect, useState } from 'react';
import { createPhotoSource, EMPTY_PHOTO_SOURCE } from '@/lib/photo-source';
import { installSessionLeaveGuard } from '@/lib/session-leave-guard';

export function usePhotoSource() {
  const [state, setState] = useState(EMPTY_PHOTO_SOURCE);
  const [controller] = useState(() => createPhotoSource({
    async decode(file) {
      const bitmap = await createImageBitmap(file);
      const usable = bitmap.width > 0 && bitmap.height > 0;
      bitmap.close();
      if (!usable) throw new Error('Empty image');
    },
    createUrl: file => URL.createObjectURL(file),
    revokeUrl: url => URL.revokeObjectURL(url),
    onChange: setState,
  }));
  useEffect(() => { controller.activate(); return () => controller.dispose(); }, [controller]);
  const hasPhoto = Boolean(state.photo);
  useEffect(() => installSessionLeaveGuard(window, hasPhoto), [hasPhoto]);
  return { ...state, controller };
}
