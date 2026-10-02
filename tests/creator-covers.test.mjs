import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CREATOR_REFERENCES } from '../lib/creator-references.ts';
import { CREATOR_COVERS, creatorCoverFor } from '../lib/creator-covers.ts';

test('四张封面绑定同一原帖，来自平台分享封面而非头像、旁荐或生成参考', () => {
  assert.equal(Object.keys(CREATOR_COVERS).length, 4);
  assert.equal(new Set(Object.values(CREATOR_COVERS).map(cover => cover.src)).size, 4);
  for (const [id, cover] of Object.entries(CREATOR_COVERS)) {
    const entry = CREATOR_REFERENCES.find(item => item.id === id);
    assert.ok(entry);
    assert.equal(cover.sourceUrl, entry.url);
    assert.equal(creatorCoverFor(entry), cover);
    assert.equal(cover.metadataField, 'lark:url:video_cover_image_url');
    assert.ok(cover.alt.includes(entry.author));
    assert.ok(Number.isFinite(Date.parse(cover.checkedAt)));
    const url = new URL(cover.src);
    assert.match(url.hostname, /^p\d+-pc-sign\.douyinpic\.com$/);
    assert.ok(url.searchParams.get('x-signature'));
    assert.equal(url.searchParams.get('sc'), 'cover');
  }
});

test('原帖不匹配或未取得封面就拒绝，不拿其他作品图片填空', () => {
  const entry = CREATOR_REFERENCES[0];
  assert.equal(creatorCoverFor({...entry, url: CREATOR_REFERENCES[1].url}), null);
  assert.equal(creatorCoverFor({...entry, platform: '微博'}), null);
  assert.equal(creatorCoverFor({...entry, id: 'missing-reference'}), null);
  assert.equal(creatorCoverFor(CREATOR_REFERENCES.find(item => item.id === 'round-cheeks-oook')), null);
});

test('本地示意与可选原帖封面分开；封面点击回原帖，错误与关闭状态不冒充实拍', async () => {
  const source = await readFile(new URL('../components/creator-library.tsx', import.meta.url), 'utf8');
  assert.match(source, /picturedEntries\.map/);
  assert.match(source, /pendingEntries\.map/);
  assert.match(source, /<CreatorCoverPreview item=\{item\} visible=\{showCovers\}/);
  assert.match(source, /visible && !failed \? <a href=\{item.url\}/);
  assert.match(source, /src=\{cover.src\}/);
  assert.match(source, /onError=\{\(\) => setFailed\(true\)\}/);
  assert.match(source, /setFailed\(false\); setAttempt/);
  assert.match(source, /对比示意待补/);
  assert.match(source, /<TutorialComparisonPreview item=\{item\}/);
  assert.match(source, /原帖封面 · 与 AI 示意分开/);
  assert.doesNotMatch(source, /<iframe|<video|\/references\/|fetch\(/);
});

test('封面懒加载、保留完整构图、可关闭外部图片，不发送上传照片', async () => {
  const source = await readFile(new URL('../components/creator-library.tsx', import.meta.url), 'utf8');
  assert.match(source, /loading="lazy" decoding="async" referrerPolicy="no-referrer"/);
  assert.match(source, /checked=\{showCovers\} onChange=\{event => setShowCovers\(event.target.checked\)\}/);
  assert.match(source, /不会发送你的上传照片/);
  const css = await readFile(new URL('../app/workspace-redesign.css', import.meta.url), 'utf8');
  assert.match(css, /\.creator-cover img \{[^}]*object-fit: contain/);
  assert.match(css, /\.creator-cover > a:focus-visible/);
});
