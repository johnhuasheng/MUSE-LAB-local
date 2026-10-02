"use client";
import { useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, ImageOff, RotateCw, Scissors, Sparkles, X, ZoomIn } from 'lucide-react';
import { CREATOR_TOPICS, creatorEvidenceLabel, creatorTopicLabel, filterCreatorReferences } from '@/lib/creator-references';
import type { CreatorReference } from '@/lib/creator-references';
import { creatorCoverFor } from '@/lib/creator-covers';
import { creatorCoverPresentation } from '@/lib/creator-cover-presentation';
import { tutorialComparisonFor } from '@/lib/tutorial-comparisons';

function TutorialComparisonPreview({ item }: { item: CreatorReference }) {
  const comparison = tutorialComparisonFor(item);
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  if (!comparison) return <p role="status">本教程对比示意尚未就绪。</p>;
  const alt = `${item.title}：左侧${comparison.before}，右侧${comparison.after}。AI虚构人物技法示意，非博主实拍，非本人试妆结果。`;
  return <>
    <figure className="creator-comparison" data-origin="ai-illustration">
      <div className="creator-comparison-badge"><Sparkles size={13} aria-hidden="true" />AI 前后示意 · 非博主实拍</div>
      {!failed ? <button className="creator-comparison-zoom" type="button" aria-label={`放大${item.title}前后示意图`} onClick={() => dialog.current?.showModal()}>
        {/* Original fictional adult pairs stored locally; never a frame from the linked creator. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={attempt} src={comparison.src} alt={alt} width={1536} height={1024} loading="lazy" decoding="async" onError={() => setFailed(true)} />
        <span className="creator-zoom-label"><ZoomIn size={14} aria-hidden="true" />放大对比</span>
      </button> : <div className="creator-cover-fallback" role="status"><ImageOff aria-hidden="true" /><p>本地对比示意暂时无法加载</p><button type="button" onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>重新加载示意图</button></div>}
      <div className="creator-comparison-labels"><span>前 · {comparison.before}</span><span>后 · {comparison.after}</span></div>
      <figcaption>{comparison.focus}</figcaption>
    </figure>
    <dialog ref={dialog} className="creator-comparison-dialog" aria-label={`${item.title}前后示意图`}>
      <div className="creator-dialog-heading"><strong>{item.title}</strong><button type="button" aria-label="关闭前后示意图" onClick={() => dialog.current?.close()}><X aria-hidden="true" /></button></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={comparison.src} alt={alt} width={1536} height={1024} loading="lazy" decoding="async" />
      <div className="creator-comparison-labels"><span>前 · {comparison.before}</span><span>后 · {comparison.after}</span></div>
      <p>AI 虚构成年人物 · 非博主实拍，非本人试妆结果。{comparison.focus}</p>
      <small>仅演示技法，不证明实际效果、人物身份一致性或科学适配率。按 Esc 可关闭。</small>
    </dialog>
  </>;
}

function CreatorCoverPreview({ item, visible }: { item: CreatorReference; visible: boolean }) {
  const cover = creatorCoverFor(item);
  const presentation = creatorCoverPresentation(item);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  if (!cover) return null;
  return <figure className="creator-cover">
    {visible && !failed ? <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`查看${item.author}的${item.title}原帖`}>
      {/* Keep the platform's signed preview URL intact; no server-side media download or optimisation. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={attempt} src={cover.src} alt={cover.alt} width={330} height={440} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      <span className="creator-cover-format" data-kind={presentation.kind}>{presentation.label}</span>
      <span className="creator-cover-link">看原帖 <ArrowUpRight size={15} aria-hidden="true" /></span>
    </a> : <div className="creator-cover-fallback" role="status"><ImageOff size={25} aria-hidden="true" /><p>{visible ? '原平台封面暂时无法加载' : '原帖封面已隐藏'}</p>{visible && <button type="button" onClick={() => { setFailed(false); setAttempt(value => value + 1); }}><RotateCw size={14} aria-hidden="true" />重新加载封面</button>}<a href={item.url} target="_blank" rel="noopener noreferrer">到原帖查看人物妆发 <ArrowUpRight size={14} aria-hidden="true" /></a></div>}
    <figcaption>{presentation.label} · {item.author}</figcaption>
  </figure>;
}

function CreatorReferenceCard({ item, showCovers }: { item: CreatorReference; showCovers: boolean }) {
  const presentation = creatorCoverPresentation(item);
  const comparison = tutorialComparisonFor(item);
  return <article className="creator-card">
    <TutorialComparisonPreview item={item} />
    <div className="creator-card-top"><span>{item.platform} / {creatorTopicLabel(item.topic)}</span>{item.topic === 'hair' ? <Scissors aria-hidden="true" /> : <BookOpen aria-hidden="true" />}</div>
    <h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}<ArrowUpRight aria-hidden="true" /></a></h3>
    <p className="creator-byline">{item.author} · {item.published}{item.commercial ? ' · 含品牌 / 工具信息' : ''}</p>
    <div className="creator-tags">{item.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
    <p className="creator-summary">{item.summary}</p>
    <span className="creator-evidence">{creatorEvidenceLabel(item)}</span>
    {comparison && <details className="creator-steps creator-practice"><summary>本站图解练习 · {comparison.practiceSteps.length} 步</summary><p className="creator-step-origin">独立编写的技法说明，配合 AI 示意；不是博主逐句字幕或实际效果证明。</p><p><strong>准备工具：</strong>{comparison.tools.join('、')}</p><ol>{comparison.practiceSteps.map(step => <li key={step}>{step}</li>)}</ol><p><strong>完成检查：</strong>{comparison.checkpoint}</p><small>{comparison.caution}</small></details>}
    {item.steps.length > 0 ? <details className="creator-steps"><summary>{item.evidence === 'public-caption' ? '来源公开配文提炼' : '来源智能文稿提炼'} · {item.steps.length} 步</summary><ol>{item.steps.map(step => <li key={step}>{step}</li>)}</ol><small>{item.limitation}</small></details> : <details className="creator-steps"><summary>原帖核对范围与限制</summary><p>{item.limitation}</p></details>}
    {creatorCoverFor(item) && <details className="creator-original"><summary>原帖封面 · 与 AI 示意分开</summary><p>{presentation.note}</p><CreatorCoverPreview item={item} visible={showCovers} /></details>}
    <a className="creator-open" href={item.url} target="_blank" rel="noopener noreferrer">看完整妆发与教程 <ArrowUpRight size={17} aria-hidden="true" /></a>
  </article>;
}

export function CreatorLibrary() {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('all');
  const [platform, setPlatform] = useState('all');
  const [showCovers, setShowCovers] = useState(false);
  const [pageSize, setPageSize] = useState(6);
  const entries = filterCreatorReferences(query, topic, platform);
  const picturedEntries = entries.filter(item => tutorialComparisonFor(item)).slice(0, pageSize);
  const pendingEntries = entries.filter(item => !tutorialComparisonFor(item));
  const comparisonCount = entries.filter(item => tutorialComparisonFor(item)).length;
  return <section id="creator-library" className="creator-library" aria-label="博主妆发原帖">
    <div className="creator-library-heading"><div><p className="eyebrow">BEFORE / AFTER · 看变化，学手法</p><h2>每个教程，都能看前后。</h2></div><span role="status">{entries.length} 条教程 · {comparisonCount} 组前后示意</span></div>
    <p className="creator-intro">每条配有独立 AI 技法对比：左侧处理前、右侧处理后。人物为虚构成年人，不是博主本人、原视频截图或你的试妆结果。真实教程请看对应原帖；文字练习与来源提炼分别标注。</p>
    <div className="creator-search"><label>搜索主题或博主<input aria-label="搜索博主原帖" type="search" value={query} onChange={event => { setQuery(event.target.value); setPageSize(6); }} placeholder="例如：八字刘海、奶咖眼影、渐变唇…" /></label><label>来源平台<select aria-label="博主原帖平台" value={platform} onChange={event => { setPlatform(event.target.value); setPageSize(6); }}><option value="all">全部已核对来源</option><option value="抖音">抖音</option><option value="微博">微博</option></select></label></div>
    <div className="creator-topic-tabs" role="group" aria-label="博主教程主题">{CREATOR_TOPICS.map(item => <button type="button" key={item.id} aria-pressed={topic === item.id} onClick={() => { setTopic(item.id); setPageSize(6); }}>{item.label}</button>)}</div>
    <label className="creator-preview-setting"><input type="checkbox" checked={showCovers} onChange={event => setShowCovers(event.target.checked)} />允许加载原平台封面（可选）<small>AI 对比图由本地加载，不受此开关影响；不会发送你的上传照片。</small></label>
    <div className="creator-grid">{picturedEntries.map(item => <CreatorReferenceCard key={item.id} item={item} showCovers={showCovers} />)}</div>
    {comparisonCount > picturedEntries.length && <div className="creator-more"><p>已展示 {picturedEntries.length} / {comparisonCount} 条，每条都有独立对比。</p><button type="button" onClick={() => setPageSize(value => value + 6)}>查看更多教程（还有 {comparisonCount - picturedEntries.length} 条）</button></div>}
    {pendingEntries.length > 0 && <details className="creator-pending"><summary>其他已核对来源 · {pendingEntries.length} 条对比示意待补</summary><p>没有对应示意图的来源不混入完整卡片，也不借用其他教程图片。</p>{pendingEntries.map(item => <div key={item.id} className="creator-pending-row"><div><strong>{item.title}</strong><span>{item.platform} · {item.author} · {creatorEvidenceLabel(item)}</span><p>{item.summary}</p></div><a href={item.url} target="_blank" rel="noopener noreferrer">看原帖 <ArrowUpRight size={15} aria-hidden="true" /></a></div>)}</details>}
    {!entries.length && <p role="status" className="creator-empty">没有已核对的同主题原帖。请减少搜索词；不混入不相关博主或伪造步骤。</p>}
    <details className="creator-rights"><summary>AI 示意、原帖来源与核对范围</summary><p>前后图为本站原创 AI 虚构成年人物技法示意，不是博主实拍、真实功效或你的生成结果。配色与位置由本站编写，只有来源提炼的部分可追溯到公开文字；没有完整视频画面就不会编造时间戳、截图或独家手法。</p><p>可选原帖封面仍来自对应抖音的分享封面元信息，仅作带署名的链接预览；本站不下载或存储博主图片视频，不去水印。分享封面不是转载授权，对外使用仍需核对平台规则与作者许可。打开外部图片时，浏览器会向原平台请求封面；不会发送你的上传照片。可见封面不等于已观看完整教程。</p><p>未取得可靠公开原帖的小红书内容不混入核对库；平台搜索链接不是已确认教程。</p><a href={`https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(query || '通勤妆教程')}`} target="_blank" rel="noopener noreferrer">小红书同主题搜索 · 尚未核对 <ArrowUpRight size={14} /></a></details>
  </section>;
}
