import type { FaceMetrics } from "./beauty-advice";

// Visible styling directions, not diagnoses of skull shape or hair quality.
export const HAIR_PRESETS = {
  "defined-coils": { label: "自然紧卷分区定型", details: ["自然轻侧分，保留真实发际线", "发根与两侧保持自然圆弧蓬松，不改变头骨", "小束紧卷逐束可辨，不能用普通大波浪或拉直替代", "耳前卷束不盖眼眉，脸周按本人颧骨与下颌微调", "肩上至肩附近的自然卷结构；不假定本人有紧卷发质，若原发质不同须本人确认模拟造型"] },
  "crown-layers": { label: "颅顶蓬松长层次", details: ["自然中分，分缝清楚但不贴头皮", "颅顶发根抬起，增加头发的外轮廓而不改变头骨", "发中到发尾为松散 S 弯，保留真实发丝", "颧骨到下颌两侧有轻层次，五官无遮挡", "长发自然披肩，不盘起"] },
  "side-volume": { label: "侧分蓬松波浪", details: ["偏侧分，分缝移到一侧", "颅顶与耳上方蓬松，不改头部骨骼", "发中形成松散大 S 波纹", "两侧脸周有弯曲发束，不遮眼睛", "长发披肩，一侧可轻别耳后"] },
  "jaw-layers": { label: "下颌脸周层次", details: ["自然中分或轻侧分", "颅顶有适度发根支撑", "发尾内弯与外翻交错，不是贴脸直线", "脸周层次从颧骨延伸至下颌，只用头发框住轮廓", "披发，保持可辨认的颈肩位置"] },
  "natural-layers": { label: "自然分缝轻层次", details: ["自然分缝，保留发际线位置", "发根有清楚但克制的蓬松度", "发中轻弯、发尾有层次，不是一整片直发", "两侧轻盈发束不覆盖眼眉", "自然披肩，不改变衣服与身体"] },
  "textured-bun": { label: "蓬松盘发＋脸周卷碎发", details: ["偏侧分或不规则松分缝，不保留贴头皮中分直发结构", "颅顶发根明显抬起，头发轮廓蓬松，不扩大头骨", "两侧碎发为松散 S 卷，发丝纹理可见", "太阳穴、耳前各留少量弯曲细发束，不遮住眼睛", "主要头发收束成后上方松散盘发，不能仍整片垂直披肩"] },
  "soft-waves": { label: "中分柔软大波浪", details: ["自然中分，发际线位置保留", "发根有轻支撑，避免贴头皮", "发中至发尾形成宽松大 S 波浪", "脸周第一道波纹从颧骨附近开始，五官不遮挡", "长发披肩，左右波纹不完全镜像"] },
  "curtain-layers": { label: "八字脸周层次", details: ["中分，两侧发束向外分开", "颅顶轻蓬松", "发尾有柔和外翻弯曲", "两侧较长八字发束从眉尾外侧延伸，不能盖眼睛或伪造发际线", "后方发量自然披肩，不改头部比例"] },
  "air-bob": { label: "轻盈下颌短发", details: ["自然轻侧分", "顶部圆弧由头发蓬松形成，不扩大头骨", "短发末端有空气感内弯，不是贴脸厚重直线", "下颌附近两侧留细层次，眼眉无遮挡", "头发长度明确到下颌与颈部之间，呈短发而非原长直发"] },
  "low-pony": { label: "松弛低马尾", details: ["自然中分或轻侧分", "颅顶发根轻抬起，不紧贴头皮", "尾部有松散弯曲，发丝质感保留", "耳前各留细发束，不遮住眼睛", "头发收在后颈低马尾，不能保持大面积披肩直发"] },
  "low-chignon": { label: "侧分低盘发", details: ["清楚侧分", "颅顶有轻柔弧度，不刻意夸大", "盘发内部松散纹理而非光滑塑料块", "耳前短弯曲碎发，五官清楚", "主体收束在后颈低发髻，不是长发披肩"] },
  "high-pony": { label: "高马尾＋颅顶支撑", details: ["头顶向后梳理，保留原发际线", "颅顶发根抬起，不扩大头骨", "马尾有松散弯曲与清楚发丝", "耳前留细短发束，不将眼角向上拉扯", "主体收束在后上方高马尾，头发造型必须可辨认"] },
  "half-up": { label: "半扎发＋柔卷", details: ["自然中分或轻侧分", "上半部发根有蓬松支撑", "下半部披发为柔和 S 卷", "两侧细层次不遮眼眉", "上半部明确收束到脑后，下半部自然披肩，不是全部原直发"] },
  "sleek-side": { label: "利落侧分别耳", details: ["清楚侧分，与原贴头皮中分区别明确", "顶部为有控制的轻弧度", "发中以顺直为主，发尾轻弯，真实发丝而非整片色块", "一侧别耳，另一侧沿颧骨留薄发束", "披发顺向后肩，不改变肩部与衣服"] },
} as const;
export type HairPresetId = keyof typeof HAIR_PRESETS;

export const STYLE_HAIR_PRESETS: Record<string, HairPresetId> = {
  "clean-skin": "natural-layers", "rosy-clean": "low-chignon", "peach-glow": "half-up", "latte-cocoa": "side-volume",
  "bronze-terra": "textured-bun", "vintage-red": "low-chignon", "cool-smoky": "textured-bun", "lilac-liner": "low-chignon",
};

export const CONTOUR_PRESETS = {
  soft: { label: "自然立体 · 保留原轮廓", details: ["颧骨下方外侧柔和阴影，不把阴影画成新下颌线", "高光只在颧骨上缘和鼻梁中段，不整脸提亮", "鼻侧仅保留浅妆影，不缩窄鼻翼，不修改骨相"] },
  lift: { label: "斜上重心 · 腮红向耳前收束", details: ["腮红从颧骨中段向耳前斜上晕染，眼下保留空白", "颧骨下缘陰影沿相同斜向柔化，不移动颧骨", "太阳穴附近过渡自然，不能用瘦脸或抬高眼角替代妆色"] },
  horizontal: { label: "横向重心 · 面中展开", details: ["腮红沿颧骨中段横向展开，不一直延伸到太阳穴", "高光集中颧骨内侧，不画纵向过长的鼻梁亮线", "下巴只用低对比妆色过渡，不缩短真实脸长"] },
  jaw: { label: "下颌妆影 · 柔化边界", details: ["下颌角外侧用比底妆稍深的柔和妆影，真实下颌线位置不变", "腮红保留在颧骨上缘，不用大片深色遮掉两侧脸", "侧脸妆影边界充分晕开，不改变本人脸宽"] },
  none: { label: "不加结构修容", details: ["不额外画鼻影或下颌阴影", "只完成所选腮红与局部眼妆高光", "保留原脸部自然阴影与骨相"] },
} as const;
export type ContourPresetId = keyof typeof CONTOUR_PRESETS;
export function recommendedContour(metrics: FaceMetrics): ContourPresetId {
  if (metrics.faceRatio > 1.27) return "horizontal";
  if (metrics.jawRatio >= .79) return "jaw";
  if (metrics.faceRatio < 1.16) return "lift";
  return "soft";
}
