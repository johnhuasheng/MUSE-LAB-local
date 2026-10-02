import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CREATOR_REFERENCES } from '../lib/creator-references.ts';
import { creatorCoverPresentation, isComparisonCover, partitionCreatorCards } from '../lib/creator-cover-presentation.ts';
import { creatorCoverFor } from '../lib/creator-covers.ts';

test('双图可优先展示，但没有原帖顺序证据就不冒称左妆前右妆后', () => {
  const brow = CREATOR_REFERENCES.find(item => item.id === 'natural-brows-yuyuyu');
  assert.equal(creatorCoverPresentation(brow).kind, 'side-by-side');
  assert.equal(creatorCoverPresentation(brow).label, '原帖双图对照');
  assert.match(creatorCoverPresentation(brow).note, /没有明确标注前后顺序/);
  assert.ok(isComparisonCover(brow));
});

test('单张、过程画面和无图来源不进入对比图区；标题写前后对比也不足以入选', () => {
  const hair = CREATOR_REFERENCES.find(item => item.id === 'low-bun-xiaochen');
  assert.equal(creatorCoverPresentation(hair).kind, 'process');
  assert.equal(isComparisonCover(hair), false);
  for (const item of CREATOR_REFERENCES.filter(item => item.id !== 'natural-brows-yuyuyu')) assert.equal(isComparisonCover(item), false);
  assert.equal(isComparisonCover({...CREATOR_REFERENCES[0], title: '真实妆前妆后对比教程'}), false);
});

test('原平台封面分类仍只认可已核对的四张，新增来源不借图；不删除数据', () => {
  const before = JSON.stringify(CREATOR_REFERENCES);
  const result = partitionCreatorCards(CREATOR_REFERENCES, 'prefer-comparison');
  assert.deepEqual(result.primary.map(item => item.id), ['natural-brows-yuyuyu']);
  assert.equal(result.other.length, 3);
  assert.deepEqual(result.pending.map(item => item.id), CREATOR_REFERENCES.filter(item => !creatorCoverFor(item)).map(item => item.id));
  assert.equal(result.pending.length, 7);
  assert.equal(new Set([...result.primary, ...result.other, ...result.pending].map(item => item.id)).size, CREATOR_REFERENCES.length);
  assert.equal(JSON.stringify(CREATOR_REFERENCES), before);
});

test('仅对比无合格图就空，所有教程仍优先双图，不用无关图片凑数', () => {
  const hair = CREATOR_REFERENCES.filter(item => item.topic === 'hair');
  const onlyHair = partitionCreatorCards(hair, 'comparison-only');
  assert.deepEqual(onlyHair.primary, []);
  assert.deepEqual(onlyHair.other, []);
  assert.equal(onlyHair.singleCount, 1);
  const all = partitionCreatorCards(CREATOR_REFERENCES, 'all');
  assert.equal(all.primary.length, 4);
  assert.equal(all.primary[0].id, 'natural-brows-yuyuyu');
  assert.deepEqual(all.other, []);
  assert.equal(partitionCreatorCards([], 'comparison-only').primary.length, 0);
});

test('AI对比作为每条主图，原始封面分类保留在独立可选区域，不改原帖地址', async () => {
  const source = await readFile(new URL('../components/creator-library.tsx', import.meta.url), 'utf8');
  assert.match(source, /<TutorialComparisonPreview item=\{item\}/);
  assert.match(source, /AI 前后示意 · 非博主实拍/);
  assert.match(source, /useState\(false\)/);
  assert.match(source, /原帖封面 · 与 AI 示意分开/);
  assert.match(source, /data-kind=\{presentation.kind\}/);
  assert.match(source, /href=\{item.url\}/);
  assert.doesNotMatch(source, /<canvas|crop\(|toDataURL\(|imagegen/);
});
