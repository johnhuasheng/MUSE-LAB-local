'use client';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Bookmark, BookOpen, Compass, ScanFace, Columns3, X } from 'lucide-react';
import { BeautyLab } from '@/app/beauty-lab';
import { TutorialLibrary } from './tutorial-library';
import { LookCatalog } from './look-catalog';
import { LookDetail } from './look-detail';
import { LookComparison } from './look-comparison';
import { DiscoveryCover } from './discovery-cover';
import { toggleComparisonId } from '@/lib/look-comparison';
import { requestTutorial, type TutorialRequest } from '@/lib/tutorial-navigation';
import { useSavedLooks } from '@/hooks/use-saved-looks';
import { WORKSPACE_CATALOG } from '@/lib/workspace-catalog';
import type { MakeupStyle } from '@/lib/makeup-catalog';

type WorkspaceView = 'discover' | 'studio' | 'tutorials' | 'saved';
const NAVIGATION = [
  { id: 'discover', label: '发现妆发', icon: Compass },
  { id: 'studio', label: '我的试妆', icon: ScanFace },
  { id: 'tutorials', label: '妆发教程', icon: BookOpen },
  { id: 'saved', label: '我的收藏', icon: Bookmark },
] as const;
function readView(): WorkspaceView {
  const value = new URL(window.location.href).searchParams.get('view');
  return NAVIGATION.some(item => item.id === value) ? value as WorkspaceView : 'discover';
}
function subscribeView(listener: () => void) {
  window.addEventListener('popstate', listener);
  window.addEventListener('muse-navigation', listener);
  return () => { window.removeEventListener('popstate', listener); window.removeEventListener('muse-navigation', listener); };
}

export function MuseApp() {
  const view = useSyncExternalStore(subscribeView, readView, () => 'discover' as WorkspaceView);
  const [studioOpened, setStudioOpened] = useState(false);
  const [detail, setDetail] = useState<{ style: MakeupStyle; variants: MakeupStyle[] } | null>(null);
  const [requestedStyle, setRequestedStyle] = useState<{ id: string; requestId: number } | null>(null);
  const [tutorialRequest, setTutorialRequest] = useState<TutorialRequest>({ style: null, requestId: 0 });
  const [selectedStyle, setSelectedStyle] = useState<MakeupStyle | null>(null);
  const [comparisonIds, setComparisonIds] = useState<string[]>([]);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [comparisonMessage, setComparisonMessage] = useState('');
  const [previousView, setPreviousView] = useState(view);
  if (previousView !== view) {
    setPreviousView(view);
    setDetail(null);
    setComparisonOpen(false);
  }
  const { saved, toggle, persistence } = useSavedLooks();
  const comparisonLooks = comparisonIds.flatMap(id => { const style = WORKSPACE_CATALOG.find(item => item.id === id); return style ? [style] : []; });
  function compare(id: string) {
    const next = toggleComparisonId(comparisonIds, id);
    setComparisonIds(next.ids);
    setComparisonMessage(next.status === 'full' ? '最多对比 3 款，请先移除一款。' : '');
  }
  const navigate = useCallback((next: WorkspaceView) => {
    if (next === 'studio') setStudioOpened(true);
    const url = new URL(window.location.href);
    url.searchParams.set('view', next); url.hash = '';
    if (readView() !== next) window.history.pushState(null, '', url);
    window.dispatchEvent(new Event('muse-navigation'));
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  const browse = useCallback(() => navigate('discover'), [navigate]);
  const tutorials = useCallback((style?: MakeupStyle) => {
    setTutorialRequest(current => requestTutorial(current, style));
    navigate('tutorials');
  }, [navigate]);
  if (view === 'studio' && !studioOpened) setStudioOpened(true);
  function tryLook(style: MakeupStyle) {
    setRequestedStyle(current => ({ id: style.id, requestId: (current?.requestId || 0) + 1 }));
    setDetail(null);
    setComparisonOpen(false);
    navigate('studio');
  }
  function learn(style: MakeupStyle) {
    setTutorialRequest(current => requestTutorial(current, style));
    setDetail(null);
    setComparisonOpen(false);
    navigate('tutorials');
  }
  return <div className="muse-app">
    <a className="workspace-skip" href="#workspace-content">跳到页面内容</a>
    <header className="workspace-header">
      <button className="workspace-brand" type="button" onClick={browse}><span className="workspace-brand-mark">m.</span><span>MUSE LAB<small>你的妆发灵感工作室</small></span></button>
      <nav aria-label="工作室主导航">{NAVIGATION.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={view === id ? 'page' : undefined} aria-controls={`workspace-${id}`} onClick={() => { if (id === 'tutorials' && !tutorialRequest.style && selectedStyle) tutorials(selectedStyle); else navigate(id); }}><Icon size={20} /><span>{label}</span>{id === 'saved' && saved.length > 0 && <b>{saved.length}</b>}</button>)}</nav>
      <span className="workspace-local">照片在本机分析</span>
    </header>
    <div className="workspace-main">
      <main id="workspace-content" className="workspace-content" tabIndex={-1}>
        {persistence === 'session' && <p className="workspace-storage-note" role="status">当前收藏只在本次页面会话保留，刷新或关闭后可能丢失。</p>}
        <section id="workspace-discover" hidden={view !== 'discover'} aria-label="发现妆发">
          <DiscoveryCover continuing={studioOpened} onStart={() => navigate('studio')} onOpen={style => setDetail({ style, variants: [style] })} />
          <div id="discover-looks"><LookCatalog savedIds={saved} comparisonIds={comparisonIds} onCompare={compare} onToggleSaved={toggle} onOpen={(style, variants) => setDetail({ style, variants })} /></div>
        </section>
        <section id="workspace-studio" hidden={view !== 'studio'} aria-label="我的试妆">
          <div className="workspace-page-heading"><h1>我的试妆</h1><p>照片分析与方案在这里完成；确认后，到 ChatGPT 手动生成，再导回对照。</p></div>
          {/* Keep a started session mounted: tab changes never discard a photo,
              approval or imported result. No photo is written to localStorage. */}
          {studioOpened && <BeautyLab presentation="guided" isActive={view === 'studio'} requestedStyle={requestedStyle} onBrowse={browse} onTutorials={tutorials} onSelectedStyleChange={setSelectedStyle} />}
        </section>
        <section id="workspace-tutorials" hidden={view !== 'tutorials'} aria-label="妆发教程">{selectedStyle && <div className="workspace-learning-context"><span>试妆方案：<strong>{selectedStyle.name}</strong></span><div>{selectedStyle.id !== tutorialRequest.style?.id && <button className="workspace-text-button" type="button" onClick={() => tutorials(selectedStyle)}>学习这款方案<ArrowRight size={14} /></button>}<button className="workspace-text-button" type="button" onClick={() => navigate('studio')}>返回我的试妆</button></div></div>}<TutorialLibrary openRequestId={tutorialRequest.requestId} selectedStyle={tutorialRequest.style} isActive={view === 'tutorials'} /></section>
        <section id="workspace-saved" hidden={view !== 'saved'} aria-label="我的收藏"><div className="workspace-page-heading"><h1>我的收藏</h1><p>把喜欢的几款放在一起对比。收藏保存在当前浏览器。</p></div><LookCatalog savedIds={saved} savedOnly comparisonIds={comparisonIds} onCompare={compare} onToggleSaved={toggle} onOpen={(style, variants) => setDetail({ style, variants })} />{!saved.length && <button type="button" className="workspace-primary" onClick={browse}>去发现妆发 <ArrowRight size={17} /></button>}</section>
      </main>
      <footer className="workspace-footer"><span>参考人物为原创 AI 图像 · 教程保留作者与来源</span><a href="/classic">旧版工作台 ↗</a></footer>
    </div>
    {(view === 'discover' || view === 'saved') && comparisonLooks.length > 0 && <aside className="comparison-tray" aria-label="妆发对比栏"><div className="comparison-tray-items">{comparisonLooks.map(style => <div key={style.id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={style.image} alt="" width={40} height={48} /><span>{style.name}</span><button type="button" aria-label={`移除对比${style.name}`} onClick={() => compare(style.id)}><X size={15} /></button></div>)}</div><div className="comparison-tray-actions"><span role="status">{comparisonMessage || `已选 ${comparisonLooks.length}/3 款${comparisonLooks.length === 1 ? ' · 再选一款即可对比' : ''}`}</span><button type="button" className="workspace-primary" disabled={comparisonLooks.length < 2} onClick={() => setComparisonOpen(true)}><Columns3 size={16} />开始对比</button><button type="button" className="workspace-text-button" onClick={() => { setComparisonIds([]); setComparisonMessage(''); }}>清空</button></div></aside>}
    <LookDetail style={detail?.style || null} variants={detail?.variants || []} saved={Boolean(detail && saved.includes(detail.style.id))} onClose={() => setDetail(null)} onVariant={style => setDetail(current => current ? { ...current, style } : null)} onSave={toggle} onTry={tryLook} onLearn={learn} />
    <LookComparison open={comparisonOpen} looks={comparisonLooks} onOpenChange={setComparisonOpen} onRemove={id => compare(id)} onTry={tryLook} onLearn={learn} />
  </div>;
}
