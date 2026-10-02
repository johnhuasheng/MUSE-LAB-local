export type TechniqueArticle = { title: string; url: string; scope: string; evidence: string; mismatch: string; checkedAt: string };
const COILS: TechniqueArticle = {
  title: "Carol’s Daughter · 手指卷分区定型步骤", url: "https://carolsdaughter.com/blogs/beauty-blog/here-s-how-to-make-your-finger-coils-last-longer", scope: "hair-technique",
  evidence: "已读取公开文字步骤：湿发梳顺、分区、小束绕指、定型后充分干燥；不是已观看的视频。",
  mismatch: "只示范自然卷束打理，不证明与你脸型匹配；直发、短发或受损发的实际可行性须另行判断，不据此安排烫染。", checkedAt: "2026-10-01",
};
const GLOSS: TechniqueArticle = {
  title: "L’Oréal Paris · 唇线与唇蜜搭配（公开标题核对）", url: "https://www.lorealparisusa.com/beauty-magazine/makeup/lip-makeup/lip-liner-and-lip-gloss", scope: "lips",
  evidence: "已核对公开标题与搜索摘要；网页正文本次未完整读取，不能称为步骤已验证。",
  mismatch: "局部唇线/唇蜜技法入口，不是本站可可棕＋樱桃红的完整妆教，也不证明本人适配；打开后核对所用配色和渐层。", checkedAt: "2026-10-01",
};
export function techniqueArticlesFor(styleId: string, scopeId: string) {
  const articles = styleId === "amber-plum-split" ? [COILS] : styleId === "cocoa-cherry-gloss" ? [GLOSS] : [];
  return articles.filter(item => item.scope === scopeId);
}
