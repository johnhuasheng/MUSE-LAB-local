'use client';
import { useState } from 'react';
import { ArrowRight, Bookmark, Search, SlidersHorizontal, Columns3, Check, X } from 'lucide-react';
import { BROWSE_CATEGORIES, BROWSE_HAIRSTYLES, EMPTY_BROWSE_FILTERS, INTENSITY_LABELS, PALETTE_LABELS, browseLooks, styleHair, type BrowseFilters } from '@/lib/workspace-catalog';
import { CATALOG_COMPLEXIONS, referenceDepthLabel } from '@/lib/catalog-complexion';
import type { MakeupStyle } from '@/lib/makeup-catalog';

export function LookCatalog({ savedIds, savedOnly = false, comparisonIds, onCompare, onToggleSaved, onOpen }: {
  savedIds: string[]; savedOnly?: boolean; onToggleSaved: (id: string) => void;
  comparisonIds: string[]; onCompare: (id: string) => void;
  onOpen: (style: MakeupStyle, variants: MakeupStyle[]) => void;
}) {
  const [filters, setFilters] = useState<BrowseFilters>(EMPTY_BROWSE_FILTERS);
  const [limit, setLimit] = useState(12);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const result = browseLooks(filters, savedOnly ? savedIds : undefined);
  const filtered = Object.keys(filters).some(key => filters[key as keyof BrowseFilters] !== EMPTY_BROWSE_FILTERS[key as keyof BrowseFilters]);
  const extraCount = [filters.depth, filters.intensity, filters.palette, filters.hair].filter(value => value !== 'all').length;
  function change(next: Partial<BrowseFilters>) { setFilters(value => ({ ...value, ...next })); setLimit(12); }
  function reset() { setFilters(EMPTY_BROWSE_FILTERS); setLimit(12); }
  return <div className="look-browser">
    <div className="look-filter-panel">
    <div className="look-search-row">
      <label className="look-search"><Search size={19} aria-hidden="true" /><span className="sr-only">{savedOnly ? '搜索我的收藏' : '搜索妆容或发型'}</span><input type="search" aria-label={savedOnly ? '搜索我的收藏' : '搜索妆容或发型'} value={filters.query} onChange={e => change({ query: e.target.value })} placeholder="搜索妆容、色彩、发型…" />{filters.query && <button type="button" aria-label="清空搜索" onClick={() => change({ query: '' })}><X size={16} /></button>}</label>
      <button className="look-filter-toggle" type="button" aria-expanded={filtersOpen} aria-controls={savedOnly ? 'saved-filters' : 'catalog-filters'} onClick={() => setFiltersOpen(value => !value)}><SlidersHorizontal size={17} />筛选{extraCount > 0 && <b>{extraCount}</b>}<span>肤色 · 妆感 · 发型</span></button>
    </div>
    <div className="look-category-row" role="group" aria-label={savedOnly ? '收藏风格分类' : '妆发风格分类'}>{BROWSE_CATEGORIES.map(item => <button key={item.id} type="button" aria-pressed={filters.category === item.id} onClick={() => change({ category: item.id })}>{item.label}</button>)}</div>
    <div className="look-extra-filters" id={savedOnly ? 'saved-filters' : 'catalog-filters'} hidden={!filtersOpen}>
      <label className="look-select"><span>参考肤色</span><select aria-label={savedOnly ? '收藏参考肤色' : '参考肤色分类'} value={filters.depth} onChange={e => change({ depth: e.target.value as BrowseFilters['depth'] })}>{CATALOG_COMPLEXIONS.filter(item => item.id !== 'near').map(item => <option key={item.id} value={item.id}>{item.id === 'all' ? '全部深浅' : item.label}</option>)}</select></label>
      <label className="look-select"><span>妆感浓淡</span><select aria-label={savedOnly ? '收藏妆感' : '妆感筛选'} value={filters.intensity} onChange={e => change({ intensity: e.target.value as BrowseFilters['intensity'] })}><option value="all">全部浓淡</option>{Object.entries(INTENSITY_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label className="look-select"><span>妆容色调</span><select aria-label={savedOnly ? '收藏妆容色调' : '妆容色调筛选'} value={filters.palette} onChange={e => change({ palette: e.target.value as BrowseFilters['palette'] })}><option value="all">全部色调</option>{Object.entries(PALETTE_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label className="look-select"><span>参考发型</span><select aria-label={savedOnly ? '收藏参考发型' : '参考发型筛选'} value={filters.hair} onChange={e => change({ hair: e.target.value as BrowseFilters['hair'] })}><option value="all">全部发型</option>{BROWSE_HAIRSTYLES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
    </div>
    {extraCount > 0 && <div className="look-active-filters" aria-label="已选筛选条件">{filters.depth !== 'all' && <button type="button" onClick={() => change({ depth: 'all' })}>肤色：{CATALOG_COMPLEXIONS.find(item => item.id === filters.depth)?.label}<X size={13} /></button>}{filters.intensity !== 'all' && <button type="button" onClick={() => change({ intensity: 'all' })}>{INTENSITY_LABELS[Number(filters.intensity) as 1 | 2 | 3]}<X size={13} /></button>}{filters.palette !== 'all' && <button type="button" onClick={() => change({ palette: 'all' })}>{PALETTE_LABELS[filters.palette]}<X size={13} /></button>}{filters.hair !== 'all' && <button type="button" onClick={() => change({ hair: 'all' })}>{BROWSE_HAIRSTYLES.find(item => item.id === filters.hair)?.label}<X size={13} /></button>}</div>}
    </div>
    <div className="look-results-heading"><p role="status">{savedOnly ? '我的收藏' : '妆发灵感'} <strong>{result.groups.length}</strong> 组{result.groups.length !== result.total && <span> · 相近配方合并浏览，保留 {result.total} 款参考</span>}</p>{filtered && <button type="button" onClick={reset}><X size={14} />清除筛选</button>}</div>
    {filters.depth !== 'all' && <p className="look-depth-note">按参考照片的表观深浅筛选，光线和妆面可能影响判断。</p>}
    <div className="look-card-grid">{result.groups.slice(0, limit).map(({ primary: style, variants }) => <article className="look-card" key={style.id}>
      <div className="look-card-photo">
        <button type="button" onClick={() => onOpen(style, variants)} aria-label={`查看${style.name}妆发详情`}>
          {/* Local fictional adult references, reused from the existing catalog. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={style.image} alt={`${style.name}妆发参考`} width={480} height={600} loading="lazy" decoding="async" />
          <span className="look-photo-label">{INTENSITY_LABELS[style.intensity]}</span>
        </button>
        <button type="button" className="look-bookmark" aria-pressed={savedIds.includes(style.id)} aria-label={`${savedIds.includes(style.id) ? '取消收藏' : '收藏'}${style.name}`} onClick={() => onToggleSaved(style.id)}><Bookmark size={18} fill={savedIds.includes(style.id) ? 'currentColor' : 'none'} /></button>
        {variants.length > 1 && <span className="look-variant-count">{variants.length} 个参考版本</span>}
      </div>
      <div className="look-card-info"><div className="look-card-title"><button type="button" onClick={() => onOpen(style, variants)}><h3>{style.name}</h3><ArrowRight size={17} /></button></div><p>{style.tags.slice(0, 2).join(' · ')}</p><div className="look-card-meta"><span className="look-palette"><i style={{ background: style.preview.eye }} /><i style={{ background: style.preview.blush }} /><i style={{ background: style.preview.lip }} />{PALETTE_LABELS[style.palette]}</span><span title={styleHair(style).label}>{styleHair(style).label}</span></div><small>参考肤色：{referenceDepthLabel(style.id)}</small><div className="look-card-actions"><button type="button" onClick={() => onOpen(style, variants)}>看方案<ArrowRight size={14} /></button><button type="button" aria-pressed={comparisonIds.includes(style.id)} aria-label={`${comparisonIds.includes(style.id) ? '取消对比' : '加入对比'}${style.name}`} onClick={() => onCompare(style.id)}>{comparisonIds.includes(style.id) ? <Check size={15} /> : <Columns3 size={15} />}{comparisonIds.includes(style.id) ? '已加入' : '对比'}</button></div></div>
    </article>)}</div>
    {!result.groups.length && <div className="workspace-empty"><SlidersHorizontal size={28} /><h3>{savedOnly && !savedIds.length ? '把喜欢的妆发先留下来' : '没有符合当前筛选的妆发'}</h3><p>{savedOnly && !savedIds.length ? '在妆发卡片上点击收藏，再回来慢慢比较。' : '试着减少关键词，或换一个肤色、妆感条件。'}</p>{filtered && <button className="workspace-primary" type="button" onClick={reset}>清除全部筛选</button>}</div>}
    {limit < result.groups.length && <div className="look-load-more"><p>已展示 {Math.min(limit, result.groups.length)} / {result.groups.length} 组</p><button className="workspace-secondary" type="button" onClick={() => setLimit(value => value + 12)}>再看 12 组 <ArrowRight size={16} /></button></div>}
  </div>;
}
