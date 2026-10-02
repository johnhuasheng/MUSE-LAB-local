import type { TrendRecipe } from "./makeup-trends.ts";

// Authored aesthetics for fictional adults, not ancestry or race recognition.
export const EASTASIA_STUDIO_RECIPES: TrendRecipe[] = [
  { id: "apricot-under-eye-blush", name: "杏粉眼下晕", english: "APRICOT HIGH CHEEK VEIL", group: "natural", palette: "warm", intensity: 2, primaryFocus: "cheeks",
    description: "杏粉色在下眼睑之下的高颧区横向柔晕，眼睑与鼻侧保留皮肤间隙；裸眼与桃玫缎唇留白，配半扎半披发，不是太阳穴斜拉或连鼻日晒。",
    occasions: ["daily", "date", "camera"], tags: ["杏粉高颧", "眼下皮肤留白", "桃玫缎唇", "半扎半披"],
    targets: ["裸米哑光上眼皮，棕色极细贴根线与自然分离上睫，下根不借腮红色，不增加卧蚕或满眼影", "自然深棕透气毛流眉，只补空隙，保留原眉峰和眉尾", "杏粉柔缎腮红仅在本人下眼睑下方的高颧皮肤横向短铺，眼睑下缘留出清楚原皮肤间隙，止于鼻翼线以上且不连鼻梁、不拉至太阳穴，不画成红肿下眼皮", "桃玫缎光沿原唇缘完整着色，保留细唇纹，不扩唇、不用透明唇油代替颜色"],
    hair: "half-up", colors: ["#a09280", "#d48d84", "#b97575"], placements: ["horizontal", "softContour"],
    query: "杏粉高颧 眼下腮红 裸眼 桃玫缎唇", international: "apricot pink high cheek under eye blush nude lids peach rose satin lips full face makeup tutorial",
    detail: { base: "本人原肤色薄缎底与局部遮瑕，保留毛孔、面颈过渡和原标记，不用粉色全脸滤镜", linerLash: "上根仅棕细线和自然分离睫，眼下腮红与下眼睑之间留原皮肤，不加粉色下眼线", highlight: "腮红是柔缎杏粉，不靠油光或加白眼袋呈现；颧外缘轻接边，不改变骨相", finish: "杏粉高颧横短色区、眼睑与鼻侧留白、桃玫缎唇和半扎半披四项均可见；上区后收，下区仍披到肩附近", avoid: ["腮红连鼻梁", "红色下眼皮", "斜拉太阳穴", "半扎变全盘发或全披发"] }, sources: [],
    subject: "fictional adult East Asian woman age 35, softly rounded face, moderately full cheeks, light-medium beige skin, dark half-up half-down hair" },
  { id: "taupe-lower-triangle", name: "灰棕外下三角", english: "TAUPE LOWER CORNER", group: "defined", palette: "neutral", intensity: 2, primaryFocus: "eyes",
    description: "灰棕柔哑光仅在真实下眼尾外侧形成小楔形，内侧与下根中央留白；裸上眼皮、克制灰玫颊与玫瑰缎唇，配下颌空气波波头。",
    occasions: ["daily", "work", "date", "camera"], tags: ["外下三角", "灰棕哑光", "下根中央留白", "空气波波头"],
    targets: ["灰棕柔哑光仅在本人下眼尾外侧皮肤小楔形铺色，贴外侧下睫根且下缘柔化，止于真实眼角附近；下根内半与中央裸肤，上眼皮裸米和极细灰棕根线，不变上眼皮外V、满下烟熏或黑色实心三角", "自然灰棕透气毛流原眉型，眉峰与眉尾不移动", "低饱和灰玫缎光在本人高颧骨克制小铺，不加深清瘦面颊凹陷", "柔玫瑰缎光在原唇缘内完整着色，保留唇纹与原体积，不扩唇、不叠镜面油光"],
    hair: "air-bob", colors: ["#86756b", "#ba9298", "#a46f7b"], placements: ["outerBlend", "softContour"],
    query: "灰棕 外下眼尾三角 裸上眼皮 玫瑰缎唇", international: "taupe matte lower outer eye triangle nude upper lids rose satin lips full face makeup tutorial",
    detail: { base: "本人原肤色薄底，保留皮肤纹理和面颈过渡，不整体变灰或漂白", linerLash: "小灰棕楔形只在外下皮肤，真实下根中央保持裸肤，上睫自然，不制造新的下眼角或粗上翼", highlight: "眼尾柔哑光，唇部细缎光，不加亮白卧蚕或满眼珠光", finish: "外下灰棕小楔形、中央下根留白、玫瑰缎唇与下颌内弯空气波波头均可见，不以拉长眼裂实现", avoid: ["上眼皮外V代替外下三角", "粗黑满下眼线", "伪造卧蚕或开放眼角", "波波短发变长发或盘发"] }, sources: [],
    subject: "fictional adult East Asian woman age 32, subtly square jaw, naturally lean cheeks, medium-light beige skin, chin-length dark airy bob" },
];
