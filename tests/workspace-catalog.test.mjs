import test from 'node:test';
import assert from 'node:assert/strict';
import { browseLooks, EMPTY_BROWSE_FILTERS, WORKSPACE_CATALOG, readSavedLooks, styleHair } from '../lib/workspace-catalog.ts';
import { referenceDepth } from '../lib/catalog-complexion.ts';

test('无需照片的图库可访问每个原配方及变体，排序不修改原数据', () => {
  const before = JSON.stringify(WORKSPACE_CATALOG);
  const result = browseLooks(EMPTY_BROWSE_FILTERS);
  assert.equal(result.total, WORKSPACE_CATALOG.length);
  const ids = result.groups.flatMap(group => group.variants.map(style => style.id));
  assert.equal(new Set(ids).size, WORKSPACE_CATALOG.length);
  assert.deepEqual([...ids].sort(), WORKSPACE_CATALOG.map(style => style.id).sort());
  assert.equal(JSON.stringify(WORKSPACE_CATALOG), before);
});
test('妆感、风格及参考深浅筛选同时生效，无符合款保持空结果', () => {
  const result = browseLooks({ ...EMPTY_BROWSE_FILTERS, category: 'eastasia', intensity: '2', depth: 'light' });
  assert.ok(result.total > 0);
  assert.ok(result.groups.flatMap(group => group.variants).every(style => style.collection === 'eastasia' && style.intensity === 2 && referenceDepth(style.id) === 'light'));
  assert.equal(browseLooks({ ...EMPTY_BROWSE_FILTERS, query: '绝对不存在的妆效' }).total, 0);
});
test('发型可从统一预设检索，收藏的确切变体不会被同组主款替代', () => {
  const byHair = browseLooks({ ...EMPTY_BROWSE_FILTERS, query: '低马尾' });
  assert.ok(byHair.total > 0);
  assert.ok(byHair.groups.flatMap(group => group.variants).every(style => [styleHair(style).label, ...styleHair(style).details, style.description, ...style.tags].join(' ').includes('低马尾')));
  const family = browseLooks(EMPTY_BROWSE_FILTERS).groups.find(group => group.variants.length > 1);
  assert.ok(family);
  const ids = family.variants.map(style => style.id);
  assert.deepEqual(browseLooks(EMPTY_BROWSE_FILTERS, ids).groups.map(group => group.primary.id).sort(), [...ids].sort());
  assert.equal(browseLooks(EMPTY_BROWSE_FILTERS, []).total, 0);
});
test('损坏、重复或过时的收藏记录可恢复，存储仅接受已知款式ID', () => {
  const id = WORKSPACE_CATALOG[0].id;
  assert.deepEqual(readSavedLooks(JSON.stringify([id, id, 'removed-id', 123, null])), [id]);
  for (const raw of ['not json', '{}', 'null', null]) assert.deepEqual(readSavedLooks(raw), []);
});
test('色调和发型精确筛选可组合，重置恢复完整图库', () => {
  const filters = { ...EMPTY_BROWSE_FILTERS, hair: 'high-pony', palette: 'neutral' };
  const result = browseLooks(filters);
  assert.ok(result.total > 0);
  assert.ok(result.groups.flatMap(group => group.variants).every(style => style.palette === 'neutral' && styleHair(style).label === '高马尾＋颅顶支撑'));
  assert.equal(browseLooks({ ...filters, query: '不可能找到的检索词' }).total, 0);
  assert.equal(browseLooks(EMPTY_BROWSE_FILTERS).total, WORKSPACE_CATALOG.length);
});
