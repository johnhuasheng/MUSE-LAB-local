import type { TrendRecipe } from "./makeup-trends.ts";

// Authored East Asian aesthetics, not an inference about the uploaded person.
export const EASTASIA_FINISH_RECIPES: TrendRecipe[] = [
  { id: "grapefruit-fine-spark", name: "西柚点闪水光", english: "GRAPEFRUIT FINE SPARK", group: "soft", palette: "warm", intensity: 2, primaryFocus: "eyes",
    description: "西柚粉珊瑚薄铺上眼皮，细闪只点在上眼皮中央；蜜桃小颊区、有色西柚水光唇与肩长细束刘海，不是满眼金属或全脸粉滤镜。",
    occasions: ["daily", "date", "camera"], tags: ["中央细闪", "西柚粉珊瑚", "有色水光唇", "肩长细束刘海"],
    targets: ["西柚粉珊瑚薄铺活动上眼皮，细碎小闪仅点在本人上眼皮中央虹膜上方；内角与最外三分之一不加闪，下眼皮裸肤，极细棕上根线止于原眼尾，自然分离睫；不加大金属片、白眼头或满下眼影", "自然暖棕毛流眉沿本人原眉弧，只补空隙，眉头透气，不漂浅或移动眉峰", "蜜桃柔缎腮红在本人高颧小范围轻拍，眼睑与鼻侧留白，不连鼻梁、不铺满面中", "西柚粉珊瑚沿原唇缘完整着色，再覆一层薄透明光；底色与唇纹可见，不只涂无色油，不扩唇"],
    hair: "natural-layers", colors: ["#c88b86", "#ce9484", "#be756e"], placements: ["softContour"],
    query: "西柚粉珊瑚 上眼皮中央细闪 西柚水光唇 妆容", international: "grapefruit pink coral central lid fine sparkle pigmented glossy lips makeup tutorial",
    detail: { base: "本人原肤色柔缎薄底，只在需要处均匀，保留毛孔与面颈过渡，不漂白底妆", linerLash: "棕细上根线结束于真实外眼角，自然分离睫；下根裸肤，不为了细闪扩大眼睛", highlight: "上眼皮中央少量细闪，内角与外侧留白；没有大金属片、白色卧蚕或背景光变动", finish: "中央小闪、西柚有色水光唇和肩长细束刘海都应可辨，头发主体仍顺披至肩", avoid: ["满眼金属或大亮片", "无色唇油替代西柚色", "蜜桃腮红连鼻梁", "细束刘海变厚齐刘海或长卷发"] }, sources: [],
    subject: "fictional adult East Asian woman age 31, gently heart-shaped outline, moderate cheeks, medium warm beige skin, shoulder smooth lob and airy separated fringe" },
  { id: "rose-lower-lip-glow", name: "暖玫下唇薄光", english: "ROSE LOWER LIP GLOW", group: "defined", palette: "neutral", intensity: 2, primaryFocus: "lips",
    description: "暖玫唇完整有色，上唇与下唇外缘柔哑，透明薄光仅在下唇中央；裸米细棕眼、玫米小颊区与后颈低马尾。",
    occasions: ["daily", "work", "date", "camera"], tags: ["下唇中央薄光", "上唇柔哑", "暖玫有色唇", "后颈低马尾"],
    targets: ["活动上眼皮裸米哑光，极细棕上根线止于原眼角，自然分离睫，下根裸肤；不加烟熏、内角亮白或大翼", "自然中性棕毛流眉沿本人原眉峰和眉尾，只补空隙，不加粗成实心块眉", "低饱和玫米柔哑腮红在本人外侧高颧小范围接边，不向面颊凹陷叠深色，不连鼻梁", "暖玫色在本人原唇缘内完整填色；上唇及下唇外缘保持柔哑光，只在下唇中央可见唇面点一小区透明薄光，主色不变；不画浅色唇心、白线、满唇漆光或扩唇"],
    hair: "low-pony", colors: ["#a48e80", "#b68b85", "#ad6a70"], placements: ["softContour"],
    query: "暖玫唇 下唇中央薄光 上唇哑光 局部光泽", international: "warm rose lips lower lip center gloss matte upper lip makeup tutorial",
    detail: { base: "本人原肤色半哑薄底，保留真实肤色、毛孔和原标记，不用全图提亮代替唇部光泽", linerLash: "细棕上根线无翼，自然分离睫，眼皮裸米留白，视觉重点仍是下唇局部光泽", highlight: "透明薄光仅在下唇中央，不用银粉、白条或把上下唇全涂亮；只用明确适用于唇部的产品", finish: "正常光线下暖玫主色完整，上唇柔哑与下唇中央薄光可区分；头发主体已收在后颈，低马尾可辨", avoid: ["整唇亮泽替代局部薄光", "浅色渐层或白线替代反光", "为涂光扩大或加厚嘴唇", "低马尾变高扎或全披"] }, sources: [],
    subject: "fictional adult East Asian woman age 39, softly square outline, lean natural cheeks, medium-light beige skin, lightly side parted low ponytail" },
];
