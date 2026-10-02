import type { TrendRecipe } from "./makeup-trends.ts";

// Original authored aesthetics; not inferred ancestry or an eyelid classifier.
export const EASTASIA_ACCENT_RECIPES: TrendRecipe[] = [
  { id: "brown-lower-lash-sketch", name: "棕色下睫细绘", english: "BROWN LOWER LASH SKETCH", group: "soft", palette: "neutral", intensity: 2, primaryFocus: "eyes",
    description: "上眼皮裸米留白，下睫根外半旁的皮肤画少量分离棕色短笔触；杏玫柔哑唇和短发半扎，不用改变眼形获得漫画感。",
    occasions: ["daily", "date", "camera"], tags: ["下根外侧细绘", "短笔触分离", "杏玫柔哑唇", "短发半扎"],
    targets: ["裸米哑光上眼皮、极细棕上根线无翼与自然分离上睫；每眼下根外半旁外侧皮肤画约四枚短细棕色笔触，靠真实睫根起笔，向外下渐细，笔触间留皮肤，内半留白；不画第二条眼缘、粗连线或假长毛，不改变眼睛大小", "自然中性棕原眉弧毛流，眉头透气，只补空隙，不画实心块眉", "低饱和杏玫柔缎在本人高颧小范围铺色，下睫细绘与腮红之间保持自然皮肤，不刷成眼下粉带", "杏玫柔哑光沿本人原唇缘完整着色，原唇峰和细纹保留，不叠透明漆光、不扩唇"],
    hair: "half-up", colors: ["#795343", "#c48d80", "#b87c72"], placements: ["softContour"],
    query: "棕色 手绘下睫毛 短细分离笔触 杏玫柔哑唇", international: "brown drawn lower lashes short separated skin strokes apricot rose soft matte lips makeup tutorial",
    detail: { base: "本人原肤色半哑薄底，原痣和皮肤纹理保留，下根旁外侧皮肤按需轻定妆", linerLash: "下根笔触是可卸眼周彩妆画在外侧皮肤，非新增长毛；先试一枚细短笔触，笔尖不指向眼球，不贴进黏膜或下移眼缘", highlight: "眼下不加白带或新影线，上眼皮裸米哑光，无大亮片", finish: "下根外半棕短线分离、上眼皮留白和杏玫柔哑唇可见；上半短发后收、下半波波发仍披在下颌至颈部", avoid: ["画成第二条下眼缘", "棕短线变黑色长假睫", "杏玫柔哑唇变透明油", "短半扎变全长卷发"] }, sources: [],
    subject: "fictional adult East Asian woman age 28, gently round face, naturally full cheeks, light-medium beige skin, short dark half-up bob" },
  { id: "pink-inner-corner-veil", name: "粉色内角薄晕", english: "PINK INNER CORNER VEIL", group: "creative", palette: "cool", intensity: 2, primaryFocus: "eyes",
    description: "粉色细缎光仅在内眼角旁外侧皮肤，向上眼皮内端短接，外半裸米留白；冷玫颊、玫棕薄缎唇与侧分顺披发。",
    occasions: ["daily", "date", "camera"], tags: ["粉色内角局部", "外半眼皮留白", "玫棕薄缎唇", "侧分顺披发"],
    targets: ["粉色细缎光只在本人内眼角旁外侧皮肤，向上眼皮最内端短接边；其余上眼皮裸米哑光、外三分之一留白、棕极细根线无翼、自然分离睫；下眼皮裸肤，不用白银光替代粉色，不画大粉烟熏或拉尖内角", "自然冷棕原眉弧毛流，保留眉头间隙与原眉峰，不画实心平眉", "低饱和冷玫缎光在本人外侧高颧小范围铺色，与内角粉晕之间留出皮肤，不连接到鼻梁或眼下", "玫棕薄缎光沿本人原唇缘完整着色，主色与细纹可见，不扩唇、不用透明油代替色底"],
    hair: "sleek-side", colors: ["#c78baf", "#ba858c", "#a16b6e"], placements: ["softContour"],
    query: "粉色 内眼角局部薄晕 外眼皮裸肤 玫棕缎光唇", international: "pink inner corner satin accent bare outer eyelid rose brown satin lips makeup tutorial",
    detail: { base: "本人原肤色柔缎薄底，保留真实皮肤与原标记，不因粉色妆效给整脸或背景套粉滤镜", linerLash: "粉色局部落在内角旁外侧皮肤，避开泪阜、黏膜与眼球；棕细上根线不外伸，下根自然", highlight: "内角只保留粉色细缎光，不改白色强提亮、银闪或米白几何弧；其余眼皮仍裸米", finish: "内角局部粉色、裸外眼皮、玫棕薄缎唇与侧分顺披发同时可辨，不照搬参考人物眼距", avoid: ["粉色铺成满眼烟熏", "涂入泪阜或拉尖眼角", "粉晕替换白银内角光", "侧分顺披发变盘发"] }, sources: [],
    subject: "fictional adult East Asian woman age 35, softly square face, moderate cheeks, medium warm beige skin, side-part smooth dark hair" },
];
