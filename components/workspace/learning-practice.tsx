'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { practiceForScope, type PracticeStep } from '@/lib/makeup-tutorial-depth';

/** A session-only checklist: learning progress never describes a real makeup result. */
export function LearningPractice({ steps, scopeId }: { steps: PracticeStep[]; scopeId: string }) {
  const current = practiceForScope(steps, scopeId);
  const [index, setIndex] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const step = current[index];
  if (!step) return <p>当前区域的文字步骤尚在整理，可切换区域或查看视频来源。</p>;
  const done = completed.includes(index);
  function toggleComplete() {
    setCompleted(value => value.includes(index) ? value.filter(item => item !== index) : [...value, index]);
  }
  return <section className="learning-practice" aria-label="分步文字练习">
    <div className="learning-practice-header"><div><h3>跟着做，一次完成一步</h3><p>按图库本款配方练习；实际位置和用量以你自己的脸、头发及产品说明为准。</p></div><span className="learning-progress" role="status">本次完成 {completed.length} / {current.length}</span></div>
    <div className="learning-step-nav" role="group" aria-label="选择练习步骤">{current.map((item, position) => <button key={`${item.region}-${item.title}`} type="button" aria-current={index === position ? 'step' : undefined} onClick={() => setIndex(position)}><span>{completed.includes(position) ? <Check size={14} aria-label="已练习" /> : position + 1}</span>{item.title}</button>)}</div>
    <article className="learning-step-body" aria-labelledby={`learning-step-${scopeId}`}>
      <p className="workspace-kicker">第 {index + 1} 步 / 共 {current.length} 步</p><h4 id={`learning-step-${scopeId}`}>{step.title}</h4>
      <p className="learning-step-tools"><strong>准备工具</strong>{step.tools}</p>
      <div className="learning-step-action"><h5>动作与顺序</h5><p>{step.action}</p></div>
      <div className="learning-step-check"><h5>完成后这样检查</h5><p>{step.check}</p></div>
      <details className="learning-step-boundary"><summary>范围边界与注意事项</summary><p>{step.boundary}</p></details>
      <div className="learning-step-actions"><button type="button" className="workspace-secondary" onClick={() => setIndex(value => value - 1)} disabled={index === 0}><ArrowLeft size={15} />上一步</button><button type="button" className={done ? 'workspace-secondary' : 'workspace-primary'} aria-pressed={done} onClick={toggleComplete}><Check size={15} />{done ? '已练习，可取消标记' : '标记这步已练习'}</button><button type="button" className="workspace-secondary" onClick={() => setIndex(value => value + 1)} disabled={index === current.length - 1}>下一步<ArrowRight size={15} /></button></div>
    </article>
    <p className="learning-practice-note">文字步骤由本站按配方编写。进度仅在本次页面会话保留，不代表已验证妆效。</p>
  </section>;
}
