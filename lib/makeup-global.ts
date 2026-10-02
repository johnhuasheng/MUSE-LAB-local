import type { TrendRecipe } from "./makeup-trends.ts";
// Original contrasting regional recipes, not ethnicity-specific makeup rules.
export const GLOBAL_RECIPES: TrendRecipe[] = [
  { id: "amber-plum-split", name: "琥珀梅紫分区", english: "AMBER PLUM SPLIT", group: "defined", palette: "neutral", intensity: 3,
    description: "上眼皮琥珀铜金缎光，下眼根外侧梅紫细晕染，上下明确分色；玫棕柔哑唇让双色眼妆成为重点。",
    occasions: ["camera", "evening"], tags: ["上下双色眼妆", "上铜金下梅紫", "玫棕哑唇"],
    targets: ["本人上活动眼皮琥珀铜金缎光，外上角暖棕柔化；下睫毛根外侧三分之二为窄梅紫晕染。上铜金、下梅紫同时可见，不把两色混在整片上眼皮，不画成金色下眼袋或紫色全眼烟熏", "中性深棕毛流眉，保留原眉峰、眉间距和眉骨", "低饱和陶玫缎光腮红沿本人颧骨上缘中外段薄叠，原肤色仍透出，不把整脸涂古铜", "玫棕柔哑光唇沿本人原唇缘完整着色，唇纹保留，不能换为漆亮正红唇"],
    hair: "defined-coils", colors: ["#b47b40", "#a66358", "#995f64"], placements: ["outerBlend", "lift", "softContour"],
    query: "上眼皮琥珀铜金 下睫根梅紫 双色分区眼妆 玫棕哑唇", international: "amber copper gold upper lid plum purple lower lash eyeshadow rose brown matte lip full face makeup tutorial",
    detail: { base: "原肤色柔缎薄底，保留毛孔与面颈色差，不为铜金眼影改变肤色", linerLash: "深棕上贴根窄线与自然分离黑睫，上下颜色分区不靠巨大黑翼替代", highlight: "琥珀铜金缎光只在上眼皮，梅紫下根保持柔雾，颧骨少量自然缎光", finish: "必须清楚看见上铜金、下梅紫和玫棕哑唇三处不同色与质地", avoid: ["紫色覆盖上眼皮", "铜金漫到下眼袋", "整脸古铜滤镜或强行拉直卷发"] }, sources: [],
    subject: "fictional adult woman age 34, oval face and balanced cheeks, medium-deep neutral brown skin, naturally tightly coiled dark hair, no celebrity likeness" },
  { id: "cocoa-cherry-gloss", name: "可可樱桃漆唇", english: "COCOA CHERRY GLOSS", group: "defined", palette: "neutral", intensity: 2,
    description: "沿原唇缘的可可棕线向樱桃红唇心柔化，透明漆光下仍看见两色过渡；灰棕裸眼与短层次发衬托主角唇。",
    occasions: ["daily", "date", "camera", "evening"], tags: ["可可棕唇线", "樱桃红唇心", "漆光双调唇"],
    targets: ["灰棕哑光活动眼皮与极细棕贴根线，天然分离睫毛；留白眼皮不能补成重烟熏或长黑翼", "中性棕自然毛流眉，眉头疏松，原眉峰和眉间距不改", "低饱和玫瑰腮红在本人颧骨中外段短弧柔化，保持原肤色与真实自然光", "可可棕唇线沿本人原唇缘，向内柔化成樱桃红唇心的双调渐层；上、下唇皆有可可外缘与红色中央，覆盖透明漆光，两个色区仍可辨，保留原唇峰和唇纹，不扩唇、不画黑硬框"],
    hair: "air-bob", colors: ["#99827b", "#b4828d", "#a7394d"], placements: ["centerFocus", "softContour", "outerBlend"],
    query: "可可棕唇线 樱桃红唇心 双调渐层 漆光唇 灰棕裸眼", international: "cocoa brown lip liner cherry red centre two tone ombre glossy lips minimal eye full face makeup tutorial",
    detail: { base: "柔缎薄底保留原肤色、毛孔与原有标记，眼唇不以全图变暖表现", linerLash: "灰棕窄根线、自然睫毛，眼妆保持低对比留白", highlight: "颧骨自然润缎，唇部透明漆光有点状反射而非金属亮片", finish: "可可外缘向樱桃红中心平滑渐层，透明漆光下颜色不消失，区别于哑光雾边或普通单色红唇", avoid: ["扩大唇体积", "黑色硬唇框", "只加透明唇油不换色", "双调变单色或哑光"] }, sources: [],
    subject: "fictional adult woman age 33, softly square face and balanced cheeks, light neutral beige skin, naturally dark brown chin length hair, no celebrity likeness" },
];
