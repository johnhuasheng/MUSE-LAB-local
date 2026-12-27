'use client';
import { useState } from 'react';
import { ArrowUpRight, BookOpen, Search, X } from 'lucide-react';
import { CREATOR_TOPICS, creatorEvidenceLabel, creatorTopicLabel, filterCreatorReferences } from '@/lib/creator-references';
import type { CreatorReference } from '@/lib/creator-references';
import { tutorialComparisonFor } from '@/lib/tutorial-comparisons';
import { creatorCoverFor } from '@/lib/creator-covers';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { MakeupStyle } from '@/lib/makeup-catalog';
import { searchVerifiedTutorials } from '@/lib/verified-tutorial-sources';
import { learningSearchLinks } from '@/lib/look-learning';
import { LookLearningPanel } from './look-learning';

export function TutorialLibrary({ initialQuery = '', selectedStyle = null, isActive = true, openRequestId = 0 }: { initialQuery?: string; selectedStyle?: MakeupStyle | null; isActive?: boolean; openRequestId?: number }) {
  const [query, setQuery] = useState(initialQuery);
  const [topic, setTopic] = useState('all');
  const [platform, setPlatform] = useState('all');
  const [count, setCount] = useState(6);
  const [detail, setDetail] = useState<CreatorReference | null>(null);
  const [showCover, setShowCover] = useState(false);
  const [previousActive, setPreviousActive] = useState(isActive);
  // The page stays mounted to preserve search/learning progress. Its portalled
  // detail must not stay open (or reopen) after browser back/forward navigation.
  if (previousActive !== isActive) {
    setPreviousActive(isActive);
    if (!isActive) { setDetail(null); setShowCover(false); }
  }
  const [libraryView, setLibraryView] = useState<'selected' | 'all'>(selectedStyle ? 'selected' : 'all');
  const [previousRequestId, setPreviousRequestId] = useState(openRequestId);
  if (previousRequestId !== openRequestId) {
    setPreviousRequestId(openRequestId);
    setLibraryView(selectedStyle ? 'selected' : 'all');
    setDetail(null);
    setShowCover(false);
  }
  const entries = filterCreatorReferences(query, topic, platform);
  const verified = platform === 'all' || platform === '哔哩哔哩' ? searchVerifiedTutorials(query, topic) : [];
  const comparison = detail ? tutorialComparisonFor(detail) : null;
  const cover = detail ? creatorCoverFor(detail) : null;
  function reset() { setQuery(''); setTopic('all'); setPlatform('all'); setCount(6); }
  return <div className={`tutorial-library${selectedStyle ? ' has-selected-look' : ''}`}>
    <div className="workspace-page-heading"><p className="workspace-kicker">LEARN THE LOOK</p><h1>妆发教程</h1><p>{selectedStyle ? '跟着所选妆发分步练习，或按技法找视频。' : '选一个想学的部位，看图解、跟着做，再打开原教程。'}</p></div>
    {selectedStyle && <div className="tutorial-library-tabs look-category-row" role="group" aria-label="教程内容"><button type="button" aria-pressed={libraryView === 'selected'} onClick={() => setLibraryView('selected')}>学习所选妆发</button><button type="button" aria-pressed={libraryView === 'all'} onClick={() => setLibraryView('all')}>浏览全部教程</button></div>}
    {selectedStyle && <div hidden={libraryView !== 'selected'}><LookLearningPanel key={selectedStyle.id} style={selectedStyle} isActive={isActive && libraryView === 'selected'} /></div>}
    <section className="tutorial-browse-all" aria-label="全部教程" hidden={Boolean(selectedStyle && libraryView !== 'all')}>
    <div className="tutorial-library-toolbar"><div className="look-search-row"><label className="look-search"><Search size={18} /><input type="search" aria-label="搜索教程主题或博主" value={query} onChange={event => { setQuery(event.target.value); setCount(6); }} placeholder="搜索眉毛、八字刘海、渐变唇…" />{query && <button type="button" aria-label="清除教程搜索" onClick={() => { setQuery(''); setCount(6); }}><X size={16} /></button>}</label><label className="look-select"><span>来源</span><select aria-label="教程来源平台" value={platform} onChange={event => { setPlatform(event.target.value); setCount(6); }}><option value="all">全部平台</option><option value="抖音">抖音</option><option value="微博">微博</option><option value="哔哩哔哩">哔哩哔哩</option></select></label></div>
    <div className="look-category-row" role="group" aria-label="教程主题">{CREATOR_TOPICS.map(item => <button key={item.id} type="button" aria-pressed={topic === item.id} onClick={() => { setTopic(item.id); setCount(6); }}>{item.label}</button>)}</div>
    </div><div className="look-results-heading"><p>{entries.length} 条图解 · {verified.length} 条原教程链接</p><span>图解为 AI 技法示意</span>{(query || topic !== 'all' || platform !== 'all') && <button type="button" onClick={reset}>重置筛选</button>}</div>
    <div className="tutorial-card-grid">{entries.slice(0, count).map(item => {
      const pair = tutorialComparisonFor(item);
      return <article className="tutorial-card" key={item.id}>
        <button type="button" className="tutorial-card-image" onClick={() => { setDetail(item); setShowCover(false); }} aria-label={`查看教程：${item.title}`}>
          {pair && <>{/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pair.src} width={1536} height={1024} alt={`${item.title}，左侧处理前、右侧处理后，AI 技法示意`} loading="lazy" /><span>AI 前后示意</span></>}
        </button>
        <div className="tutorial-card-body"><span>{item.platform} · {creatorTopicLabel(item.topic)}</span><h2>{item.title}</h2><p>{item.author} · {item.published}</p><div className="tutorial-tags">{item.tags.slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}</div><button type="button" className="workspace-primary" onClick={() => { setDetail(item); setShowCover(false); }}>查看教程 <BookOpen size={16} /></button></div>
      </article>;
    })}</div>
    {!entries.length && <div className="workspace-empty"><Search size={30} /><h3>{verified.length ? '这个主题暂未配备图解卡片' : '还没有这个主题的教程'}</h3><p>{verified.length ? '已核对的原教程入口列在下方，可直接打开学习。' : '试试更短的词，或者浏览已整理的主题。'}</p><button type="button" className="workspace-secondary" onClick={reset}>清除筛选，查看全部教程</button></div>}
    {count < entries.length && <div className="look-load-more"><button type="button" className="workspace-secondary" onClick={() => setCount(value => value + 6)}>查看更多教程（还有 {entries.length - count} 条）</button></div>}
    {verified.length > 0 && <details className="look-learning-methods learning-sources" open={!entries.length}><summary>更多原教程链接 · {verified.length} 条</summary><p>已核对原页可达、作者与标题；未完整观看画面操作。</p>{verified.map(source => <article key={source.id}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <ArrowUpRight size={14} /></a><p>{source.author} · 哔哩哔哩 · 核对 {source.checkedAt}</p><details><summary>核对范围与使用限制</summary><p>{source.limitation}</p></details></article>)}</details>}
    {query && <details className="look-learning-search learning-other-platforms" open={!entries.length && !verified.length}><summary>到其他平台继续查找「{query}」</summary><div className="look-learning-links">{learningSearchLinks(query).map(link => <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer">{link.label}<ArrowUpRight size={14} /></a>)}</div><small>关键词搜索入口，具体结果以原平台为准。</small></details>}
    </section>
    <Dialog open={Boolean(detail) && isActive} onOpenChange={open => { if (!open) setDetail(null); }}><DialogContent className="tutorial-detail-dialog">{detail && isActive && <>
      <DialogHeader><p className="workspace-kicker">{detail.platform} / {creatorTopicLabel(detail.topic)}</p><DialogTitle>{detail.title}</DialogTitle><DialogDescription>{detail.author} · {detail.published} · {creatorEvidenceLabel(detail)}</DialogDescription></DialogHeader>
      {comparison && <figure className="tutorial-detail-comparison">{/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={comparison.src} alt={`${detail.title}，AI 虚构成年人物前后技法示意，非博主实拍`} width={1536} height={1024} /><div><span>前 · {comparison.before}</span><span>后 · {comparison.after}</span></div><figcaption>AI 虚构人物示意 · {comparison.focus}</figcaption></figure>}
      <p className="tutorial-detail-summary">{detail.summary}</p>
      {comparison && <section className="tutorial-detail-steps"><h3>图解练习 · {comparison.practiceSteps.length} 步</h3><p>本站根据技法独立编写，配合上面的 AI 示意。</p><p><strong>准备：</strong>{comparison.tools.join('、')}</p><ol>{comparison.practiceSteps.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}</ol><p><strong>完成检查：</strong>{comparison.checkpoint}</p><small>{comparison.caution}</small></section>}
      <details className="tutorial-source-detail"><summary>原帖文字与核对范围</summary><p>{detail.limitation}</p>{detail.steps.length > 0 && <><h3>{detail.evidence === 'public-caption' ? '公开配文提炼' : '公开智能文稿提炼'}</h3><ol>{detail.steps.map(step => <li key={step}>{step}</li>)}</ol></>}<small>{detail.commercial ? '原帖含品牌或工具信息。' : ''}来源核对程度以标注为准，未完整观看的视频不标为内容已验证。</small></details>
      {cover && <details className="tutorial-source-detail"><summary>查看原平台封面</summary><label><input type="checkbox" checked={showCover} onChange={event => setShowCover(event.target.checked)} />加载原平台图片</label><p>图片由原平台加载。你的上传照片不会随此请求发送。</p>{showCover && <a href={detail.url} target="_blank" rel="noopener noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="tutorial-original-cover" src={cover.src} alt={cover.alt} width={330} height={440} referrerPolicy="no-referrer" /></a>}</details>}
      <div className="tutorial-detail-actions"><a href={detail.url} className="workspace-primary" target="_blank" rel="noopener noreferrer">到 {detail.platform} 看原教程 <ArrowUpRight size={17} /></a><button type="button" className="workspace-secondary" onClick={() => setDetail(null)}>返回教程列表</button></div>
    </>}</DialogContent></Dialog>
  </div>;
}
