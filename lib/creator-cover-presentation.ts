import type { CreatorReference } from './creator-references';
import { creatorCoverFor } from './creator-covers.ts';

export type CreatorImageMode = 'prefer-comparison' | 'all' | 'comparison-only';
export type CreatorCoverPresentation = {
  kind: 'before-after' | 'side-by-side' | 'single' | 'process';
  label: string; note: string; observedFrom: string;
};

// Cover presentation only, not identity verification, retouch detection or matching scores.
const PRESENTATIONS: Readonly<Record<string, CreatorCoverPresentation>> = {
  'natural-brows-yuyuyu': {
    kind: 'side-by-side', label: '原帖双图对照',
    note: '原帖封面左右并排展示；没有明确标注前后顺序，不自行标成左妆前、右妆后。',
    observedFrom: '用户提供的2026-10-02网页截图与同帖分享封面元信息',
  },
  'low-bun-xiaochen': {
    kind: 'process', label: '教学过程封面', note: '当前封面是操作中的画面，没有前后对比；完整扎发效果需到原帖查看。',
    observedFrom: '用户提供的2026-10-02网页截图',
  },
};

export function creatorCoverPresentation(reference: CreatorReference): CreatorCoverPresentation {
  return PRESENTATIONS[reference.id] ?? {
    kind: 'single', label: '单张原帖封面', note: '这张封面没有已核对的前后对照，不把标题中的妆前妆后当作图片已对比。',
    observedFrom: '封面未核对到前后对照，保守展示',
  };
}

export function isComparisonCover(reference: CreatorReference) {
  const kind = creatorCoverPresentation(reference).kind;
  return Boolean(creatorCoverFor(reference)) && (kind === 'before-after' || kind === 'side-by-side');
}

export function partitionCreatorCards(entries: CreatorReference[], mode: CreatorImageMode) {
  const pictured = entries.filter(item => creatorCoverFor(item));
  const comparisons = pictured.filter(isComparisonCover);
  const singles = pictured.filter(item => !isComparisonCover(item));
  const pending = entries.filter(item => !creatorCoverFor(item));
  return {
    primary: mode === 'all' ? [...comparisons, ...singles] : comparisons,
    other: mode === 'prefer-comparison' ? singles : [],
    pending, comparisons, singleCount: singles.length,
  };
}
