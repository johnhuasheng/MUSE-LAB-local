import test from 'node:test';
import assert from 'node:assert/strict';
import { createPhotoSource } from '../lib/photo-source.ts';

const photo = name => new File(['fixture'], name, { type: 'image/png' });
function fixture(decode = async () => {}) {
  const states = [], revoked = [], accepted = [];
  let sequence = 0;
  const source = createPhotoSource({ decode, createUrl: () => `blob:photo-${++sequence}`, revokeUrl: url => revoked.push(url), onChange: state => states.push(state) });
  return { source, revoked, accepted, state: () => states.at(-1), select: file => source.select(file, () => accepted.push(file.name)) };
}
function deferred() { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; }

test('无效或损坏的替换图片不提交，不清除当前有效照片和方案', async () => {
  const item = fixture(async file => { if (file.name === 'broken.png') throw new Error('bad bytes'); });
  await item.select(photo('original.png'));
  const original = item.state().photo;
  for (const file of [new File(['text'], 'notes.txt', { type: 'text/plain' }), photo('broken.png')]) {
    await item.select(file);
    assert.equal(item.state().photo, original);
    assert.ok(item.state().error);
    assert.equal(item.state().reading, false);
  }
  assert.deepEqual(item.accepted, ['original.png']);
  assert.deepEqual(item.revoked, []);
});

test('较慢的旧读取不能覆盖最后一次选择，只接受当前图片', async () => {
  const slow = deferred();
  const item = fixture(file => file.name === 'slow.png' ? slow.promise : Promise.resolve());
  await item.select(photo('original.png'));
  const earlier = item.select(photo('slow.png'));
  await item.select(photo('new.png'));
  slow.resolve(); await earlier;
  assert.equal(item.state().photo.name, 'new.png');
  assert.deepEqual(item.accepted, ['original.png', 'new.png']);
  assert.deepEqual(item.revoked, ['blob:photo-1']);
});

test('取消替换保留当前照片，晚到的解码结果不再提交', async () => {
  const slow = deferred();
  const item = fixture(file => file.name === 'slow.png' ? slow.promise : Promise.resolve());
  await item.select(photo('original.png'));
  const earlier = item.select(photo('slow.png'));
  item.source.cancelRead(); slow.resolve(); await earlier;
  assert.equal(item.state().photo.name, 'original.png');
  assert.equal(item.state().reading, false);
  assert.deepEqual(item.accepted, ['original.png']);
});

test('清空和卸载释放照片地址，未完成的读取不复活会话', async () => {
  const slow = deferred();
  const item = fixture(file => file.name === 'slow.png' ? slow.promise : Promise.resolve());
  await item.select(photo('original.png'));
  const earlier = item.select(photo('slow.png'));
  item.source.clear(); slow.resolve(); await earlier;
  assert.equal(item.state().photo, null);
  assert.deepEqual(item.revoked, ['blob:photo-1']);
  await item.select(photo('next.png'));
  item.source.dispose(); item.source.dispose();
  assert.deepEqual(item.revoked, ['blob:photo-1', 'blob:photo-2']);
  assert.deepEqual(item.accepted, ['original.png', 'next.png']);
});

test('超过18MB的文件不启动解码或替换当前照片', async () => {
  let reads = 0;
  const item = fixture(async () => { reads++; });
  await item.select(photo('original.png'));
  await item.select({ name: 'large.png', type: 'image/png', size: 18 * 1024 * 1024 + 1 });
  assert.equal(reads, 1);
  assert.match(item.state().error, /18 MB/);
  assert.equal(item.state().photo.name, 'original.png');
});
