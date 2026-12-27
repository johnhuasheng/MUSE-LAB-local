'use client';

import { ArrowRight, BookOpen, Scissors, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { lookComparisonFacts, MAX_COMPARISON_LOOKS, resolveComparedLooks } from '@/lib/look-comparison';
import type { MakeupStyle } from '@/lib/makeup-catalog';

export type LookComparisonProps = {
  open: boolean;
  looks: readonly MakeupStyle[];
  onOpenChange: (open: boolean) => void;
  onRemove: (id: string) => void;
  onTry: (style: MakeupStyle) => void;
  onLearn: (style: MakeupStyle) => void;
};

export function LookComparison({ open, looks, onOpenChange, onRemove, onTry, onLearn }: LookComparisonProps) {
  const comparedLooks = resolveComparedLooks(looks.map(style => style.id), looks);
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="look-comparison-dialog">
      <DialogHeader className="look-comparison-header">
        <p className="workspace-kicker">COMPARE / 妆发对比</p>
        <DialogTitle className="look-comparison-title">放在一起，更容易选。</DialogTitle>
        <DialogDescription>最多对比 {MAX_COMPARISON_LOOKS} 款，看看眼妆、唇色和发型有什么不同。</DialogDescription>
      </DialogHeader>
      {comparedLooks.length > 0 ? <>
        <div className="look-comparison-scroll" role="region" aria-label="妆发对比内容，可横向滚动" tabIndex={0}>
          <div className="look-comparison-grid" data-count={comparedLooks.length}>
            {comparedLooks.map(style => {
              const facts = lookComparisonFacts(style);
              return <article className="look-comparison-card" key={style.id} aria-label={`${style.name}对比详情`}>
                <div className="look-comparison-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={style.image} alt={`${style.name}妆发参考`} width={480} height={600} loading="lazy" />
                  <button type="button" className="look-comparison-remove" aria-label={`移除${style.name}的对比`} onClick={() => onRemove(style.id)}><X size={16} /></button>
                </div>
                <div className="look-comparison-card-body">
                  <h3>{style.name}</h3>
                  <div className="look-comparison-tags"><span>{facts.intensity}</span><span>{facts.palette}</span></div>
                  <dl className="look-comparison-facts">
                    <div><dt><i aria-hidden="true" style={{ background: style.preview.eye }} />眼妆</dt><dd>{facts.eyes}</dd></div>
                    <div><dt><i aria-hidden="true" style={{ background: style.preview.lip }} />唇妆</dt><dd>{facts.lips}</dd></div>
                    <div><dt><Scissors size={15} aria-hidden="true" />发型</dt><dd>{facts.hair}</dd></div>
                  </dl>
                  <details className="look-comparison-details"><summary>眉颊与发型细节</summary>
                    {facts.targets.filter(item => item.region !== '眼妆' && item.region !== '唇妆').map(item => <p key={item.region}><strong>{item.region}：</strong>{item.target}</p>)}
                    <ul>{facts.hairDetails.map(line => <li key={line}>{line}</li>)}</ul>
                  </details>
                  <div className="look-comparison-actions">
                    <button type="button" className="workspace-primary" onClick={() => { onOpenChange(false); onTry(style); }} aria-label={`选用${style.name}试妆`}>选用这款试妆<ArrowRight size={16} /></button>
                    <button type="button" className="workspace-secondary" onClick={() => { onOpenChange(false); onLearn(style); }} aria-label={`学习${style.name}步骤与教程`}><BookOpen size={16} />学步骤与教程</button>
                  </div>
                </div>
              </article>;
            })}
          </div>
        </div>
        <p className="look-comparison-note">{comparedLooks.length === 1 ? '还可以回图库加入另外两款。' : ''} 参考图展示妆发效果；上传照片后，再按你的五官位置调整方案。</p>
      </> : <div className="look-comparison-empty"><h3>还没有加入对比的妆发</h3><p>回图库选择 2—3 款喜欢的妆发，就能并排比较。</p><button type="button" className="workspace-primary" onClick={() => onOpenChange(false)}>回到图库<ArrowRight size={16} /></button></div>}
    </DialogContent>
  </Dialog>;
}
