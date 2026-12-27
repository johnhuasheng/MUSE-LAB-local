import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installSessionLeaveGuard } from '../lib/session-leave-guard.ts';

function page() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); },
    listeners,
  };
}
test('没有照片时不安装离开警告，不影响普通浏览', () => {
  const target = page();
  const dispose = installSessionLeaveGuard(target, false);
  assert.equal(target.listeners.size, 0);
  dispose();
});
test('有照片时请求原生离开确认，清除会话后卸载监听', () => {
  const target = page();
  const dispose = installSessionLeaveGuard(target, true);
  let prevented = false;
  const event = { returnValue: undefined, preventDefault() { prevented = true; } };
  target.listeners.get('beforeunload')(event);
  assert.equal(prevented, true);
  assert.equal(event.returnValue, '');
  dispose();
  assert.equal(target.listeners.size, 0);
  dispose();
});
test('不会监听站内导航、拦截链接或写入照片', () => {
  const target = page();
  installSessionLeaveGuard(target, true);
  assert.deepEqual([...target.listeners.keys()], ['beforeunload']);
});
test('页面保留搜索状态但离开时清除临时弹窗的接线合同', () => {
  const tutorial = readFileSync(new URL('../components/workspace/tutorial-library.tsx', import.meta.url), 'utf8');
  assert.match(tutorial, /open=\{Boolean\(detail\) && isActive\}/);
  assert.match(tutorial, /if \(!isActive\) \{ setDetail\(null\); setShowCover\(false\); \}/);
  const app = readFileSync(new URL('../components/workspace/muse-app.tsx', import.meta.url), 'utf8');
  assert.match(app, /if \(previousView !== view\) \{\s*setPreviousView\(view\);\s*setDetail\(null\);\s*setComparisonOpen\(false\);/);
});
