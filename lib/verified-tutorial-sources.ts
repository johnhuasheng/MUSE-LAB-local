import { canonicalReferenceId } from './eastasia-reference-variants.ts';
import { makeupTutorialTargets } from './makeup-tutorial-targets.ts';
export type VerifiedTutorialSource = {
  id: string; title: string; author: string; url: string; topic: 'whole' | 'eyes' | 'hair' | 'contour';
  published: string; checkedAt: string; tags: string[]; techniques?: string[]; hairPresets?: string[];
  evidence: string; limitation: string;
};
// Source pages returned HTTP 200 and title/author metadata on 2026-10-04.
// No downloaded creator imagery or invented transcript/colour-equivalence.
export const VERIFIED_TUTORIAL_SOURCES: VerifiedTutorialSource[] = [
  { id: 'lyn-visible-gradient', title: '眼妆画不出层次？单眼皮内双如何解决“睁眼没”【入门级教程】', author: '陈呐喊lyn', url: 'https://www.bilibili.com/video/BV1QK4y1m7fV/', topic: 'eyes', published: '2021-04-15', checkedAt: '2026-10-04', tags: ['眼皮空间', '睁眼检查', '层次眼影', '单眼皮', '内双'], techniques: ['rootGradient', 'shadow'], evidence: '原页可达 · 标题、作者、日期核对', limitation: '局部层次眼妆主题；未观看，不保证颜色、范围与本款完全相同。' },
  { id: 'lyn-root-liner', title: '终来！单眼皮无压力的眼线教程！肿不是事儿！！', author: '陈呐喊lyn', url: 'https://www.bilibili.com/video/BV1cjdmBVEjW/', topic: 'eyes', published: '2026-04-21', checkedAt: '2026-10-04', tags: ['眼线', '根线', '眼皮空间', '单眼皮'], techniques: ['liner', 'horizontalLiner', 'puppyLiner'], evidence: '原页可达 · 标题、作者、日期核对', limitation: '借眼线主题作基础学习入口；具体线尾方向未观看核对，本款方向仍按上方配方执行。' },
  { id: 'lyn-daily-follow', title: '单眼皮日常妆｜15分钟跟画版｜新手请进！带着你化妆～', author: '陈呐喊lyn', url: 'https://www.bilibili.com/video/BV1Pg411y7GX/', topic: 'whole', published: '2022-08-06', checkedAt: '2026-10-04', tags: ['日常', '新手', '整妆', '跟画', '单眼皮'], evidence: '原页可达 · 标题、作者、日期核对', limitation: '日常整妆学习入口，尚未核对完整配色与步骤；不能标成本站任一配方的同款视频。' },
  { id: 'taohua-low-bun', title: '这才是出门最好看的低盘发', author: '梦里桃花别样红', url: 'https://www.bilibili.com/video/BV1bsTt6LECh/', topic: 'hair', published: '2026-07-04', checkedAt: '2026-10-04', tags: ['低盘发', '低发髻', '盘发'], hairPresets: ['low-chignon'], evidence: '原页可达 · 标题、作者、日期核对', limitation: '低收结构主题已核对，未观看具体固定手势；仅低盘发入口，不作为高盘发、马尾或脸型适配证据。' },
  { id: 'julie-hongkong-smoke', title: '港风复古小烟熏眼妆｜秋冬低饱和御姐妆容', author: '化妆师Julie', url: 'https://www.bilibili.com/video/BV1Aw411A7U5/', topic: 'eyes', published: '2023-10-07', checkedAt: '2026-10-04', tags: ['港风', '烟熏', '低饱和', '眼妆'], techniques: ['smoky'], evidence: '原页可达 · 标题、作者、日期核对', limitation: '烟熏局部主题，尚未观看色相与铺色范围；本款灰紫或深棕仍按配方，不称完全同款。' },
  { id: 'shinkansen-blush-basics', title: '从0开始的腮红教程：工具、位置、打法、颜色、风格与搭配', author: '新干线C', url: 'https://www.bilibili.com/video/BV1xx411U7fw/', topic: 'contour', published: '2017-04-23', checkedAt: '2026-10-04', tags: ['腮红', '晕染', '工具', '位置', '新手'], evidence: '原页可达 · 标题、作者、日期核对', limitation: '基础腮红主题，未观看每个落点，不证明任一脸型的固定模板适合本人；跟练时以实际颧骨为准。' },
];
export function searchVerifiedTutorials(query: string, topic = 'all') {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return VERIFIED_TUTORIAL_SOURCES.filter(source => (topic === 'all' || source.topic === topic)
    && words.every(word => [source.title, source.author, ...source.tags].join(' ').toLowerCase().includes(word)));
}
export function verifiedMethodsFor(styleId: string, scopeId: string, hairPreset?: string) {
  const brief = makeupTutorialTargets(canonicalReferenceId(styleId));
  return VERIFIED_TUTORIAL_SOURCES.filter(source => scopeId === 'eyes' ? source.techniques?.includes(brief?.eyeTechniqueId || '')
    : scopeId === 'hair-technique' ? source.hairPresets?.includes(hairPreset || '')
      : scopeId === 'contour-technique' ? source.topic === 'contour' : false);
}
