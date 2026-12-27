import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_COMPARISON_LOOKS, toggleComparisonId, resolveComparedLooks, lookComparisonFacts } from '../lib/look-comparison.ts';
import { WORKSPACE_CATALOG, styleHair } from '../lib/workspace-catalog.ts';
import { getMakeupVisualTargets } from '../lib/makeup-visual-targets.ts';

const [first, second, third, fourth] = WORKSPACE_CATALOG;

test('对比最多三款，满额不覆盖已有选择，移除后可以继续加入', () => {
  const original = [first.id, second.id, third.id];
  assert.equal(MAX_COMPARISON_LOOKS, 3);
  assert.deepEqual(toggleComparisonId(original, fourth.id), { ids: original, status: 'full' });
  const removed = toggleComparisonId(original, second.id);
  assert.deepEqual(removed, { ids: [first.id, third.id], status: 'removed' });
  assert.deepEqual(toggleComparisonId(removed.ids, fourth.id), { ids: [first.id, third.id, fourth.id], status: 'added' });
  assert.deepEqual(original, [first.id, second.id, third.id]);
});

test('对比解析去重并忽略旧ID，保持用户顺序与确切参考变体', () => {
  const variant = WORKSPACE_CATALOG.find(style => style.referenceBaseId);
  assert.ok(variant);
  const base = WORKSPACE_CATALOG.find(style => style.id === variant.referenceBaseId);
  assert.ok(base);
  const ids = [variant.id, 'missing-look', variant.id, base.id, third.id, fourth.id];
  assert.deepEqual(resolveComparedLooks(ids, WORKSPACE_CATALOG).map(style => style.id), [variant.id, base.id, third.id]);
  assert.deepEqual(toggleComparisonId([first.id, first.id], second.id), { ids: [first.id, second.id], status: 'added' });
  assert.deepEqual(resolveComparedLooks([], WORKSPACE_CATALOG), []);
});

test('对比眼唇配方和发型来自现有统一数据，不使用另写的适配结论', () => {
  for (const style of WORKSPACE_CATALOG) {
    const facts = lookComparisonFacts(style);
    const targets = getMakeupVisualTargets(style);
    assert.equal(facts.eyes, targets.find(item => item.region === '眼妆').target);
    assert.equal(facts.lips, targets.find(item => item.region === '唇妆').target);
    assert.equal(facts.hair, styleHair(style).label);
    assert.deepEqual(facts.hairDetails, styleHair(style).details);
    assert.deepEqual(facts.targets, targets);
    assert.ok(facts.intensity && facts.palette && facts.eyes && facts.lips && facts.hair);
    assert.equal('matchRate' in facts, false);
  }
});
