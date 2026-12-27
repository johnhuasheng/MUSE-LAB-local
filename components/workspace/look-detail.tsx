'use client';
import { ArrowRight, Bookmark, BookOpen, Scissors } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getMakeupVisualTargets } from '@/lib/makeup-visual-targets';
import { INTENSITY_LABELS, PALETTE_LABELS, styleHair } from '@/lib/workspace-catalog';
import type { MakeupStyle } from '@/lib/makeup-catalog';

export function LookDetail({ style, variants, saved, onClose, onVariant, onSave, onTry, onLearn }: {
  style: MakeupStyle | null; variants: MakeupStyle[]; saved: boolean;
  onClose: () => void; onVariant: (style: MakeupStyle) => void; onSave: (id: string) => void;
  onTry: (style: MakeupStyle) => void; onLearn: (style: MakeupStyle) => void;
}) {
  return <Dialog open={Boolean(style)} onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="look-detail-dialog">
      {style && <><div className="look-detail-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={style.image} alt={`${style.name}完整妆发参考`} width={720} height={900} />
        <span>原创 AI 妆发参考</span>
      </div><div className="look-detail-body">
        <DialogHeader><p className="workspace-kicker">LOOK / {style.english}</p><DialogTitle className="look-detail-title">{style.name}</DialogTitle><DialogDescription className="look-detail-description">{style.description}</DialogDescription></DialogHeader>
        <div className="look-detail-tags"><span>{INTENSITY_LABELS[style.intensity]}</span><span>{PALETTE_LABELS[style.palette]}</span>{style.tags.slice(0, 2).map(tag => <span key={tag}>{tag}</span>)}</div>
        <div className="look-detail-actions"><button type="button" className="workspace-primary" onClick={() => onTry(style)}>用这款开始试妆 <ArrowRight size={17} /></button><button type="button" className="workspace-secondary" onClick={() => onSave(style.id)} aria-pressed={saved}><Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />{saved ? '已收藏' : '收藏'}</button></div>
        <button type="button" className="workspace-text-button" onClick={() => onLearn(style)}><BookOpen size={16} />学习本款妆发步骤与对应教程<ArrowRight size={15} /></button>
        {variants.length > 1 && <div className="look-detail-variants"><strong>同组参考</strong><div>{variants.map(variant => <button key={variant.id} type="button" aria-pressed={variant.id === style.id} onClick={() => onVariant(variant)}><i style={{ background: variant.preview.lip }} />{variant.name}</button>)}</div></div>}
        <div className="look-recipe"><h3>这款妆的关键</h3>{getMakeupVisualTargets(style).map(({ region, target }) => <div key={region}><strong>{region}</strong><p>{target}</p></div>)}</div>
        <details className="look-hair-details"><summary><Scissors size={17} />{styleHair(style).label}</summary><ol>{styleHair(style).details.map(line => <li key={line}>{line}</li>)}</ol></details>
        <details className="look-hair-details"><summary><BookOpen size={17} />查看本款文字步骤</summary><ol>{style.steps.map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}</ol></details>
        <p className="look-detail-note">上传照片后会按你的位置调整眼、颊、唇与头发；保留你的五官和肤色。</p>
      </div></>}
    </DialogContent>
  </Dialog>;
}
