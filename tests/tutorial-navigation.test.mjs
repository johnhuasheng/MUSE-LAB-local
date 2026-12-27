import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { requestTutorial } from '../lib/tutorial-navigation.ts';

test('重复学习同款仍发出新打开请求，保持配方对象不变', () => {
  const style = { id: 'rosy-clean' };
  const current = { style, requestId: 1 };
  const next = requestTutorial(current, style);
  assert.equal(next.style, style);
  assert.equal(next.requestId, 2);
  assert.deepEqual(current, { style, requestId: 1 });
});

test('切换款式以显式选择为准，不复用旧款式', () => {
  const first = { id: 'rosy-clean' };
  const second = { id: 'lilac-liner' };
  const next = requestTutorial({ style: first, requestId: 4 }, second);
  assert.equal(next.style, second);
  assert.equal(next.requestId, 5);
});

test('无款式请求清除本款目标，仍具有独立请求编号', () => {
  assert.deepEqual(requestTutorial({ style: { id: 'rosy-clean' }, requestId: 8 }), { style: null, requestId: 9 });
});

test('教程请求只切换内容，整库不重建，同款学习面板保留身份（源代码合同）', () => {
  const app = readFileSync(new URL('../components/workspace/muse-app.tsx', import.meta.url), 'utf8');
  assert.match(app, /<TutorialLibrary openRequestId=\{tutorialRequest.requestId\}/);
  assert.doesNotMatch(app, /<TutorialLibrary key=/);
  assert.equal((app.match(/requestTutorial\(current, style\)/g) || []).length, 2);
  const library = readFileSync(new URL('../components/workspace/tutorial-library.tsx', import.meta.url), 'utf8');
  assert.match(library, /setLibraryView\(selectedStyle \? 'selected' : 'all'\)/);
  assert.match(library, /<LookLearningPanel key=\{selectedStyle.id\}/);
});
