'use client';

import { ArrowDown, ArrowUpRight, ScanFace } from 'lucide-react';
import { WORKSPACE_CATALOG } from '@/lib/workspace-catalog';
import type { MakeupStyle } from '@/lib/makeup-catalog';

const COVER_LOOKS = ['rosy-clean', 'rose-date'].flatMap(id => {
  const style = WORKSPACE_CATALOG.find(item => item.id === id);
  return style ? [style] : [];
});

export function DiscoveryCover({ continuing, onStart, onOpen }: {
  continuing: boolean;
  onStart: () => void;
  onOpen: (style: MakeupStyle) => void;
}) {
  function browse() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('discover-looks')?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
  }

  return <div className="discovery-cover">
    <div className="discovery-cover-copy">
      <p className="discovery-cover-eyebrow"><span />THE BEAUTY EDIT</p>
      <h1>让风格，<span>更像你。</span></h1>
      <p className="discovery-cover-description">发现让你心动的妆发。<br />从一张照片，找到属于你的表达。</p>
      <div className="discovery-cover-actions">
        <button type="button" className="workspace-primary" onClick={onStart}><ScanFace size={17} />{continuing ? '继续我的试妆' : '从我的照片开始'}<ArrowUpRight size={16} /></button>
        <button type="button" className="discovery-cover-browse" onClick={browse}>浏览妆发<ArrowDown size={15} /></button>
      </div>
      <p className="discovery-cover-note">探索灵感 · 对比细节 · 开始试妆</p>
    </div>
    <div className="discovery-cover-art" aria-label="封面妆发参考">
      {COVER_LOOKS.map((style, index) => <button key={style.id} type="button" className={`discovery-cover-portrait discovery-cover-portrait-${index + 1}`} onClick={() => onOpen(style)} aria-label={`查看封面${style.name}妆发详情`}>
        {/* Existing local fictional references; their colors and recipes are unchanged. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={style.image} alt={`${style.name}封面参考`} width={480} height={600} fetchPriority={index === 0 ? 'high' : 'auto'} decoding="async" />
        <span className="discovery-cover-image-tag">{index === 0 ? 'FRESH & ROSY' : 'SOFT ROMANCE'}</span>
        <span className="discovery-cover-caption"><span><small>0{index + 1} / 精选妆发</small><strong>{style.name.split(' · ')[0]}</strong></span><span className="discovery-cover-image-arrow"><ArrowUpRight size={18} /></span></span>
      </button>)}
    </div>
  </div>;
}
