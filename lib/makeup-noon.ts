import type { TrendRecipe } from "./makeup-trends.ts";
import { HAIR_PRESETS, type HairPresetId } from "./look-details.ts";

// Original technique-led extensions, not an asserted popularity chart.
export const NOON_RECIPES: TrendRecipe[] = [
  {
    id: "matcha-soft", name: "抹茶柔雾", english: "MATCHA SOFT", group: "natural", palette: "neutral", intensity: 2,
    description: "低饱和灰抹茶哑光眼皮、米灰短根线与玫棕缎唇；不是橄榄金属或薄荷眼线。",
    occasions: ["daily", "work", "date"], tags: ["灰抹茶", "哑光眼影", "玫棕缎唇"],
    targets: ["灰抹茶哑光薄铺活动眼皮，外三分之一叠灰卡其，眼窝边缘米灰柔化；绿色仍可辨，不用金铜珠光或薄荷亮线替代", "灰棕疏松毛流，保留原眉峰与眉头透明感", "低饱和玫棕腮红沿颧骨中段横向柔雾展开，绿色仅在眼部", "玫棕缎光唇完整填色，原唇缘自然，不用裸白或深咖雾唇替代"],
    hair: "natural-layers", colors: ["#8e9a73", "#bb8b87", "#a46c69"], placements: ["horizontal", "softContour", "outerBlend"],
    query: "抹茶柔雾妆 灰绿色哑光眼影 玫棕缎光唇", international: "muted matcha green matte eyeshadow rose brown satin lips makeup tutorial",
    detail: { base: "薄层柔缎底妆，T区轻定妆，保留原肤色毛孔", linerLash: "灰卡其棕窄根线结束在原眼尾，棕黑自然睫毛不遮绿眼皮", highlight: "颧骨窄范围透明缎光，眼皮不加金属反光", finish: "灰抹茶哑光眼、柔雾玫棕颊与有色缎唇三种区域清楚", avoid: ["金铜橄榄眼替代", "荧光绿或薄荷眼线", "全脸绿色滤镜"] }, sources: [],
    subject: "fictional adult East Asian woman age 30, rounded face with naturally full cheeks, medium-light neutral skin, no celebrity likeness",
  },
  {
    id: "silver-thread", name: "银丝细翼", english: "SILVER THREAD", group: "creative", palette: "cool", intensity: 3,
    description: "留白米灰眼皮上有银色细短翼，灰棕根线提供轮廓，区别于整眼银白霜感。",
    occasions: ["camera", "evening"], tags: ["银色细眼线", "留白眼皮", "冷玫雾唇"],
    targets: ["米灰眼皮留白，金属银细线沿上睫毛根外半段延伸成短翼，银线和深灰棕根线可分辨；不铺满银白眼影", "冷灰棕毛流眉，保持本人原眉弧", "灰玫腮红在颧骨上缘短弧柔散，妆感低于银线", "冷玫豆沙柔哑光唇均匀着色，边缘保持原唇线，不叠漆亮唇油"],
    hair: "sleek-side", colors: ["#c5c8ce", "#b18b9a", "#95677e"], placements: ["softContour", "outerBlend"],
    query: "银色细翼眼线 留白眼皮 冷玫哑光唇", international: "thin silver wing eyeliner negative space muted rose matte lips makeup tutorial",
    detail: { base: "薄层半哑光底妆，原肤色保持，无银白假面", linerLash: "银色细翼之外只留灰棕窄根线，细密自然睫毛让银线露出", highlight: "眼皮不铺珠光；颧骨小范围透明光，银反射仅在线条", finish: "银色细线与裸眼皮留白形成明确边界，不能成为全眼霜银", avoid: ["整眼银白珠光", "把眼角拉长", "全图冷蓝滤镜"] }, sources: [],
    subject: "fictional adult Black woman age 33, square face with balanced natural cheeks, deep brown neutral skin, no celebrity likeness",
  },
  {
    id: "cherry-halo", name: "樱莓环晕", english: "CHERRY HALO", group: "defined", palette: "cool", intensity: 3,
    description: "樱桃莓红内外眼皮与浅粉中央形成环晕，搭配克制豆沙唇，区别于酒红晚宴的双重深色重点。",
    occasions: ["camera", "evening", "date"], tags: ["樱莓红眼影", "中央环晕", "豆沙柔雾唇"],
    targets: ["樱桃莓红哑光在活动眼皮内外段，中央浅玫粉缎光形成清楚环晕，深莓棕贴根；不能整眼刷成单一酒红或普通棕烟熏", "中性冷棕原形毛流眉，不增加眉骨高度", "低饱和粉豆沙腮红在颧骨中内侧横向柔化，饱和度低于眼影", "冷豆沙柔哑光唇沿原唇缘完整填色，眼妆是主重点，不用深莓红唇抢色"],
    hair: "side-volume", colors: ["#a94462", "#bc8b99", "#a87783"], placements: ["horizontal", "centerFocus", "softContour"],
    query: "樱桃莓红环晕眼妆 halo 豆沙哑光唇", international: "cherry berry red halo eyeshadow dusty rose matte lips makeup tutorial",
    detail: { base: "薄层柔雾底妆，眼周按需遮瑕，面颊毛孔保持", linerLash: "深莓棕细根线、自然扇形睫毛，中央浅粉反射无遮挡", highlight: "浅玫粉缎光只在眼皮中央，颧骨透明微光，不抹金铜", finish: "内外樱莓红与中央浅粉的环晕可辨，颊唇克制不退回裸白", avoid: ["酒红眼与深红唇双重点", "暖棕普通烟熏", "改变瞳色或全脸红滤镜"] }, sources: [],
    subject: "fictional adult South Asian woman age 35, long face with gently lean natural cheeks, medium brown skin, no celebrity likeness",
  },
  {
    id: "ivory-double-wing", name: "象牙双翼", english: "IVORY DOUBLE WING", group: "creative", palette: "neutral", intensity: 3,
    description: "深棕窄根短翼与象牙白浮空短线形成双翼留白，搭配柔桃颊唇，不是大面积白眼影。",
    occasions: ["camera", "evening"], tags: ["象牙白浮空线", "双翼留白", "裸桃缎唇"],
    targets: ["裸米眼皮留白，上睫毛根深棕短翼；外上方独立象牙白短浮空线，两线间保留原皮肤，线条不穿眼球也不移动眼角", "中性灰棕毛流眉，原眉峰保持", "裸桃乳霜腮红在颧骨中外段斜上柔化，浓度低于双翼对比", "裸桃粉缎光唇有明确底色，原唇形不改，不漂白嘴唇"],
    hair: "high-pony", colors: ["#e4dfd0", "#c89587", "#b58278"], placements: ["lift", "outerBlend", "softContour"],
    query: "象牙白双翼眼线 浮空线 留白 裸桃缎光唇", international: "ivory white floating double wing graphic eyeliner peach satin lips makeup tutorial",
    detail: { base: "薄层均匀原肤色、鼻翼轻定妆，保留肤色深浅与自然纹理", linerLash: "深棕短根翼与象牙白浮空短线独立，棕黑自然睫毛不能盖住留白", highlight: "眼皮主体哑光米色，不加全眼白珠光；颧骨小面积润光", finish: "深根线、象牙浮空线和中间皮肤留白同时可辨", avoid: ["白色眼影铺满", "把白线画进眼球", "缩小或放大眼睛"] }, sources: [],
    subject: "fictional adult Latina woman age 29, oval face with balanced cheeks, naturally tan skin, no celebrity likeness",
  },
];

export function createNoonReferencePrompt(recipe: TrendRecipe) {
  const hair = HAIR_PRESETS[recipe.hair as HairPresetId];
  return `Use case: photorealistic-natural. Asset type: original MUSE LAB makeup and hairstyle reference portrait. Create ONE vertical 1024x1536 photorealistic head-and-shoulders studio portrait of ${recipe.subject}. Front-facing, both eyes open, calm expression, entire hair structure visible, plain warm-grey backdrop and soft neutral frontal light, real pores and hair strands. This is a fictional adult, not a user-photo edit, not a celebrity.\nExact makeup recipe: ${recipe.name} / ${recipe.english}.\nEyes: ${recipe.targets[0]}\nBrows: ${recipe.targets[1]}\nCheeks: ${recipe.targets[2]}\nLips: ${recipe.targets[3]}\nBase: ${recipe.detail.base}\nLiner and lashes: ${recipe.detail.linerLash}\nLocal highlight: ${recipe.detail.highlight}\nVisible finish: ${recipe.detail.finish}\nHair, required visible structure: ${hair.label}; ${hair.details.join("；")}。Dark natural hair, no accessories covering face. Neutral simple top. Each named color and technique must actually be visible at thumbnail size, while retaining real skin texture and plausible application. Do not change natural skin color to match makeup. Avoid: ${recipe.detail.avoid.join("; ")}; no text, no watermark, no collage, no split view, no makeup packaging, no jewellery covering face. Output one complete finished portrait.`;
}
