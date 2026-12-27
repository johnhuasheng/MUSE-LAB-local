'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Play, Search } from 'lucide-react';
import type { MakeupStyle } from '@/lib/makeup-catalog';
import { createLookLearning, learningSearchLinks } from '@/lib/look-learning';
import { techniqueVideosFor } from '@/lib/technique-videos';
import { verifiedMethodsFor } from '@/lib/verified-tutorial-sources';
import { styleHair } from '@/lib/workspace-catalog';
import { LearningPractice } from './learning-practice';
import type { TutorialVideo } from '@/lib/video-relevance';
type ScopeResult = { id: string; available: boolean; videos: TutorialVideo[]; retrieval?: { candidateCount: number; shownCount: number; checkedAt: string } };
export function LookLearningPanel({ style, isActive }: { style: MakeupStyle; isActive: boolean }) {
  const learning = useMemo(() => createLookLearning(style), [style]);
  const [scopeId, setScopeId] = useState('whole');
  const [mode, setMode] = useState<'practice' | 'videos'>('practice');
  const tabId = useId();
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'unavailable'>('idle');
  const [results, setResults] = useState<ScopeResult[]>([]);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => { if (!isActive) abort.current?.abort(); return () => { abort.current?.abort(); }; }, [isActive]);
  const scope = learning.scopes.find(item => item.id === scopeId) || learning.scopes[0];
  const hair = styleHair(style);
  const methods = techniqueVideosFor(style.id, scope.id, style.hairPreset);
  const verified = verifiedMethodsFor(style.id, scope.id, style.hairPreset);
  const live = results.find(item => item.id === scope.id);
  async function search() {
    abort.current?.abort(); const controller = new AbortController(); abort.current = controller;
    setStatus('loading'); setResults([]);
    try {
      const response = await fetch('/api/tutorial-videos', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queries: learning.plans.map(plan => plan.scopes[0].query), searchPlans: learning.plans }), signal: controller.signal });
      if (!response.ok) throw new Error('Search unavailable');
      const data = await response.json() as { scopeResults?: ScopeResult[][] };
      if (!Array.isArray(data.scopeResults)) throw new Error('Invalid result');
      if (!controller.signal.aborted) { setResults(data.scopeResults.flat()); setStatus(data.scopeResults.flat().some(item => item.available) ? 'ready' : 'unavailable'); }
    } catch { if (abort.current === controller) setStatus(controller.signal.aborted ? 'idle' : 'unavailable'); }
  }
  return <section className="look-learning-panel" aria-label={`本款教程：${style.name}`}>
    <div className="look-learning-heading"><div><p className="workspace-kicker">当前学习的妆发</p><h2>{style.name}</h2><p>妆容配方 + {hair.label}</p></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={style.image} width={90} height={110} alt={`${style.name}本款参考`} /></div>
    <div className="learning-mode-tabs" role="tablist" aria-label="学习方式" onKeyDown={event => { if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return; event.preventDefault(); const next = event.key === 'Home' ? 'practice' : event.key === 'End' ? 'videos' : mode === 'practice' ? 'videos' : 'practice'; setMode(next); document.getElementById(`${tabId}-${next}-tab`)?.focus(); }}><button type="button" role="tab" id={`${tabId}-practice-tab`} aria-controls={`${tabId}-practice`} aria-selected={mode === 'practice'} tabIndex={mode === 'practice' ? 0 : -1} onClick={() => setMode('practice')}><BookOpen size={17} />跟着文字练习</button><button type="button" role="tab" id={`${tabId}-videos-tab`} aria-controls={`${tabId}-videos`} aria-selected={mode === 'videos'} tabIndex={mode === 'videos' ? 0 : -1} onClick={() => setMode('videos')}><Play size={17} />找对应视频</button></div>
    <div className="look-category-row" role="group" aria-label="本款教程范围">{learning.scopes.map(item => <button type="button" key={item.id} aria-pressed={scope.id === item.id} onClick={() => setScopeId(item.id)}>{({ whole: '整妆', eyes: '眼妆', lips: '唇妆', 'hair-technique': '发型', 'contour-technique': '腮红' })[item.id] || item.label}</button>)}</div>
    <div role="tabpanel" id={`${tabId}-practice`} aria-labelledby={`${tabId}-practice-tab`} hidden={mode !== 'practice'}>{learning.scopes.map(item => <div key={item.id} hidden={item.id !== scope.id}><LearningPractice steps={item.id === 'hair-technique' ? learning.practice.hair : item.id === 'contour-technique' ? learning.practice.contour : learning.practice.makeup} scopeId={item.id} /></div>)}</div>
    <div role="tabpanel" id={`${tabId}-videos`} aria-labelledby={`${tabId}-videos-tab`} hidden={mode !== 'videos'}>
    <div className="look-learning-search"><p><strong>本款搜索词：</strong>{scope.query}</p><button type="button" className="workspace-primary" onClick={search} disabled={status === 'loading'}><Search size={16} />{status === 'loading' ? '正在查找各区域教程…' : '查找本款 B站视频候选'}</button><details className="learning-other-platforms"><summary>去其他平台按本款关键词搜索</summary><div className="look-learning-links">{learningSearchLinks(scope.query, scope.internationalQuery).map(link => <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer">到{link.label}搜索 <ArrowUpRight size={14} /></a>)}</div></details><small>只发送妆发关键词；候选按标题筛选，内容需打开视频确认。</small></div>
    {status !== 'idle' && <div className="look-learning-results" role="status">{status === 'loading' ? <p>正在核对各区域的标题，通常需要数秒。</p> : <><h3>当前区域的视频候选</h3>{live?.videos.length ? <ul>{live.videos.map(video => <li key={video.url}><a href={video.url} target="_blank" rel="noopener noreferrer">{video.title} <ArrowUpRight size={14} /></a><p>{video.author} · {video.matchReason}</p></li>)}</ul> : <p>{live?.available ? '检索已完成，暂未找到标题满足本款全部条件的候选。可查看下方局部学习入口，或到其他平台按本款词搜索。' : '当前平台检索受限。下方已核对的原教程链接和其他平台搜索入口仍可使用。'}</p>}{live?.retrieval && <small>本次检索 {live.retrieval.candidateCount} 条候选，当前区域展示 {live.retrieval.shownCount} 条。</small>}</>}</div>}
    <details className="look-learning-methods learning-sources"><summary>相关局部手法 · {methods.length + verified.length} 条原教程入口</summary><p>这些来源用于学习局部手法；本款配色、方向和范围见文字方案。</p>{!methods.length && !verified.length && <p>当前区域还没有核对过的局部来源，可使用上面的本款检索词继续查找。</p>}
      {verified.map(source => <article key={source.id}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <ArrowUpRight size={14} /></a><p>{source.author} · {source.checkedAt} · {source.evidence}</p><details><summary>核对范围与使用限制</summary><p>{source.limitation}</p></details></article>)}
      {methods.map(source => <article key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <ArrowUpRight size={14} /></a><p>{source.author} · 核对日期 {source.checkedAt} · {source.practice}</p><details><summary>核对范围与本款差别</summary><p>{source.evidence || '曾核对公开标题，详细操作仍需打开确认。'}</p><p>{source.mismatch}</p></details></article>)}
    </details>
    </div>
  </section>;
}
