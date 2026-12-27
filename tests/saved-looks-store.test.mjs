import test from 'node:test';
import assert from 'node:assert/strict';
import { createSavedLooksStore, SAVED_LOOKS_KEY } from '../lib/saved-looks-store.ts';
import { WORKSPACE_CATALOG } from '../lib/workspace-catalog.ts';

const [first, second, third] = WORKSPACE_CATALOG.map(style => style.id);
function fixture(ids = []) {
  let value = JSON.stringify(ids);
  const storage = {
    getItem(key) { assert.equal(key, SAVED_LOOKS_KEY); return value; },
    setItem(key, next) { assert.equal(key, SAVED_LOOKS_KEY); value = next; },
  };
  return { storage, replace(next) { value = next; } };
}

test('收藏写入失败后仍立即生效，后续操作和其他标签旧值不会覆盖当前会话', () => {
  const data = fixture([first]);
  const store = createSavedLooksStore(() => data.storage);
  assert.deepEqual(store.getSnapshot().saved, [first]);
  data.storage.setItem = () => { throw new Error('Quota exceeded'); };
  assert.deepEqual(store.toggle(second), { saved: [first, second], persistence: 'session' });
  assert.deepEqual(store.getSnapshot().saved, [first, second]);
  data.replace(JSON.stringify([third]));
  assert.deepEqual(store.getSnapshot().saved, [first, second]);
  data.replace(null);
  assert.deepEqual(store.toggle(first), { saved: [second], persistence: 'session' });
  assert.deepEqual(store.toggle(third).saved, [second, third]);
});

test('正常存储时接收跨标签更新与删除，删除不会恢复陈旧收藏', () => {
  const data = fixture([first]);
  const store = createSavedLooksStore(() => data.storage);
  assert.deepEqual(store.toggle(second).saved, [first, second]);
  data.replace(JSON.stringify([third]));
  assert.deepEqual(store.getSnapshot(), { saved: [third], persistence: 'local' });
  data.replace(null);
  assert.deepEqual(store.getSnapshot(), { saved: [], persistence: 'local' });
  assert.deepEqual(store.toggle(second).saved, [second]);
});

test('存储最初不可读或中途不可读时保留可用的会话收藏', () => {
  const blocked = createSavedLooksStore(() => { throw new Error('Blocked'); });
  assert.deepEqual(blocked.getSnapshot(), { saved: [], persistence: 'session' });
  assert.deepEqual(blocked.toggle(first).saved, [first]);
  const data = fixture([second]);
  const store = createSavedLooksStore(() => data.storage);
  store.getSnapshot();
  data.storage.getItem = () => { throw new Error('Blocked'); };
  assert.deepEqual(store.getSnapshot(), { saved: [second], persistence: 'session' });
  assert.deepEqual(store.toggle(third).saved, [second, third]);
});

test('快照在无变化时稳定，损坏或未知收藏不会写入有效列表', () => {
  const data = fixture([first, first, 'missing-look']);
  const store = createSavedLooksStore(() => data.storage);
  const snapshot = store.getSnapshot();
  assert.deepEqual(snapshot.saved, [first]);
  assert.strictEqual(store.getSnapshot(), snapshot);
  assert.strictEqual(store.toggle('missing-look'), snapshot);
  data.replace('{broken');
  const empty = store.getSnapshot();
  assert.deepEqual(empty.saved, []);
  assert.strictEqual(store.getSnapshot(), empty);
});
