import type { TrendRecipe } from "./makeup-trends.ts";

// Technique-led original recipes. References are generated independently;
// no creator portraits, popularity claims or user-photo training examples.
export const NOON_SECOND_RECIPES: TrendRecipe[] = [
  {
    id: "petrol-reverse", name: "墨蓝下晕", english: "PETROL REVERSE", group: "creative", palette: "cool", intensity: 3,
    description: "上眼皮留白，下睫毛根外半段墨蓝柔晕；蓝色重点在下方，不是满眼蓝烟熏。",
    occasions: ["camera", "evening"], tags: ["墨蓝下眼线", "上眼皮留白", "灰玫缎唇"],
    targets: ["上眼皮仅米灰哑光留白，上根线窄灰棕；墨蓝色晕染在下睫毛根中外半段，外端短收束，不向下刷成眼袋，不铺满上眼皮", "冷灰棕细毛流眉，保持原眉弧与眉间距", "低饱和灰玫腮红沿颧骨上缘短弧柔散，不抢下眼线重点", "灰玫豆沙缎光唇有明确底色，沿原唇缘填色，不涂深蓝或漂白裸唇"],
    hair: "sleek-side", colors: ["#294d66", "#b18c9b", "#976d84"], placements: ["softContour", "outerBlend"],
    query: "墨蓝下眼线 反向眼线 晕染 上眼皮留白 灰玫缎光唇", international: "navy blue reverse lower eyeliner bare upper lid dusty rose satin lips makeup tutorial",
    detail: { base: "原肤色薄层半哑光，眼下按需遮瑕而不抹平纹理", linerLash: "蓝色仅在下根线中外段可见，上睫毛自然扇开，不用上方粗黑翼替代", highlight: "眼内角透明微光，上眼皮不加金属蓝或大亮片", finish: "上方留白与下方短墨蓝柔晕对比清楚，仍是本人原眼形", avoid: ["全眼蓝烟熏", "蓝眼袋或蓝黑眼圈", "把外眼角拉长"] }, sources: [],
    subject: "fictional adult East Asian woman age 31, diamond-shaped face with gently lean natural cheeks, light-medium neutral skin, no celebrity likeness",
  },
  {
    id: "champagne-half-cut", name: "香槟半截", english: "CHAMPAGNE HALF CUT", group: "defined", palette: "warm", intensity: 3,
    description: "棕色眼窝与香槟金内半眼皮形成半截断边界；外眼尾柔和，不是全眼均匀珠光。",
    occasions: ["camera", "evening"], tags: ["半截断眼窝", "香槟金内眼皮", "玫棕缎唇"],
    targets: ["暖米棕哑光在眼窝上缘、可可棕在外眼尾；内侧至中央香槟金缎光眼皮形成清楚半截断弧边，外侧三分之一仍柔晕，不能全眼均匀铺金", "中性棕原形毛流眉，眉峰不抬高", "柔和玫棕腮红沿颧骨中外段斜上收束，边界充分柔化", "玫棕缎光唇完整填色，饱和度低于眼窝对比，不做漆光大红唇"],
    hair: "low-chignon", colors: ["#c6ac79", "#b58683", "#a67172"], placements: ["lift", "outerBlend", "softContour"],
    query: "香槟金半截断眼妆 half cut crease 棕色眼窝 玫棕缎光唇", international: "champagne gold half cut crease brown outer corner rose brown satin lips tutorial",
    detail: { base: "薄层柔缎底妆，保留原肤色与真实毛孔", linerLash: "棕黑窄根线与短外翼，睫毛不能遮住内半截断弧边", highlight: "香槟反光只在内半活动眼皮，眼窝仍哑光，背景光线不变", finish: "内半截断、外半柔晕、上方哑光眼窝三个区域有层次", avoid: ["全眼金色珠光", "凭空加高眼窝骨相", "粗黑线遮住半截断"] }, sources: [],
    subject: "fictional adult Black woman age 34, pear-shaped face with naturally full cheeks, deep brown warm skin, no celebrity likeness",
  },
  {
    id: "burgundy-lash", name: "莓棕睫羽", english: "BURGUNDY LASH", group: "soft", palette: "cool", intensity: 2,
    description: "裸米眼皮与酒红莓棕睫毛形成局部色彩重点，搭配玫粉颊唇；不以酒红眼影替代睫毛颜色。",
    occasions: ["daily", "date", "camera"], tags: ["酒红睫毛膏", "裸米眼皮", "玫粉缎唇"],
    targets: ["裸米哑光眼皮保持留白，灰棕窄根线；上睫毛从根到尖有可见酒红莓棕睫毛膏，下睫少量呼应，不刷红色大眼影或满眼烟熏", "中性灰棕毛流眉，保留原眉头疏密", "低饱和玫粉腮红在颧骨中内侧横向淡晕，不能大面积红颊盖过彩色睫毛", "玫粉缎光唇沿原唇缘均匀着色，不用深酒红唇改成晚宴双重点"],
    hair: "air-bob", colors: ["#793449", "#bd8b9b", "#b17689"], placements: ["horizontal", "centerFocus", "softContour"],
    query: "酒红莓棕睫毛膏 彩色睫毛 裸眼皮 玫粉缎光唇", international: "burgundy wine red mascara bare eyelids rose pink satin lips tutorial",
    detail: { base: "原肤色薄层柔雾，保留皮肤纹理与眼下自然明暗", linerLash: "彩色重点是酒红莓棕睫毛，根尖均可辨，不加厚黑假睫毛覆盖", highlight: "眼内角小范围透明提亮，不加红金珠光到眼皮", finish: "裸眼皮、酒红睫羽与玫粉缎唇分区清楚，颜色来自睫毛膏不是瞳色", avoid: ["酒红烟熏代替睫毛膏", "瞳孔变酒红", "黑色厚睫毛盖掉颜色"] }, sources: [],
    subject: "fictional adult Southeast Asian woman age 29, softly square face with balanced natural cheeks, medium warm-neutral skin, no celebrity likeness",
  },
  {
    id: "berry-core-ombre", name: "莓心双调", english: "BERRY CORE OMBRE", group: "soft", palette: "cool", intensity: 2,
    description: "唇心莓红与外缘冷豆沙有清楚的两色渐层，微缎而非透明唇油；眼部克制米灰留白。",
    occasions: ["daily", "date", "camera"], tags: ["莓红唇心", "冷豆沙外缘", "双调渐层唇"],
    targets: ["浅米灰哑光薄铺活动眼皮，灰棕细根线和自然睫毛，眼部不加莓红烟熏或大亮片", "冷中性棕毛流眉，原眉弧与眉头保持", "低饱和粉豆沙腮红在颧骨中内侧小范围集中，向外柔化，唇部仍是主重点", "唇外缘冷豆沙完整薄填色，唇心莓红向外渐淡融合，中央与外围两色可辨；微缎无漆光，不用单一均匀粉色或黑棕唇线替代"],
    hair: "half-up", colors: ["#a29391", "#bd8b9d", "#b54267"], placements: ["centerFocus", "horizontal", "softContour"],
    query: "莓红唇心 冷豆沙外缘 双调渐层唇 ombre lips", international: "berry red center dusty rose outer lip two tone ombre satin lip tutorial",
    detail: { base: "薄层柔缎底妆，肤色不提白，不磨平唇周皮肤", linerLash: "灰棕窄根线在原眼尾结束，自然棕黑睫毛不抢唇部", highlight: "颧骨透明小面积缎光，唇中央仅微缎反射，不叠镜面唇油", finish: "冷豆沙外缘与莓红唇心均有颜色，渐层柔和但两区仍可见", avoid: ["单一均匀粉唇", "九零黑棕唇线", "缩小嘴唇或只加透明唇油"] }, sources: [],
    subject: "fictional adult European woman age 36, heart-shaped face with gently lean natural cheeks, light neutral skin with natural freckles, no celebrity likeness",
  },
];
