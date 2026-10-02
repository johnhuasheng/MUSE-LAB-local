import { CREATOR_REFERENCES } from '../lib/creator-references.ts';
import { CREATOR_COVERS } from '../lib/creator-covers.ts';
import { mkdir, writeFile } from 'node:fs/promises';

const out = new URL('../assets/creator-card-covers/qa/', import.meta.url);
await mkdir(out, {recursive: true});
const checks = await Promise.all(Object.entries(CREATOR_COVERS).map(async ([id, cover]) => {
  try {
    let method = 'HEAD';
    let response = await fetch(cover.src, {method, signal: AbortSignal.timeout(15000)});
    if (response.status === 405) {
      method = 'GET headers only';
      response = await fetch(cover.src, {signal: AbortSignal.timeout(15000)});
      await response.body?.cancel();
    }
    return {id, sourceUrl: cover.sourceUrl, coverHost: new URL(cover.src).hostname, status: response.status,
      contentType: response.headers.get('content-type'), bytes: Number(response.headers.get('content-length')) || null,
      checkedAt: new Date().toISOString(), method, imageSaved: false};
  } catch (error) { return {id, sourceUrl: cover.sourceUrl, error: error.message, imageSaved: false}; }
}));
const report = {checkedAt: new Date().toISOString(), originalEntries: CREATOR_REFERENCES.length, coverEntries: Object.keys(CREATOR_COVERS).length,
  missingCovers: CREATOR_REFERENCES.filter(item => !CREATOR_COVERS[item.id]).map(item => item.id), checks,
  browserAcceptance: 'pending', note: 'Response-header checks are not browser rendering or a claim of media reuse permission. When HEAD is unsupported, cancel the GET body without saving any image/video files.'};
await writeFile(new URL('cover-headers.json', out), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
