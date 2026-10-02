import type { TrendRecipe } from "./makeup-trends.ts";

// Authored aesthetics, not a classifier for ancestry or eyelid fold type.
export const EASTASIA_DETAIL_RECIPES: TrendRecipe[] = [
  { id: "beige-lower-ridge", name: "米杏下睑细光", english: "BEIGE LOWER RIDGE", group: "natural", palette: "neutral", intensity: 2, primaryFocus: "eyes",
    description: "米杏细缎光只落在原有下睑中央窄凸面，灰棕软影贴其自然下缘，两端渐淡；裸上眼皮、桃米颊和玫米亮唇，配侧分后颈低髻。",
    occasions: ["daily", "date", "camera"], tags: ["原有下睑细光", "中央窄范围", "不新造卧蚕", "侧分低髻"],
    targets: ["米杏细缎光只在本人原有下睑中央窄凸面，灰棕极浅软影仅顺自然下缘，两端在内外眼角前渐淡；上眼皮裸米、棕细根线无翼，下睫自然，不加粗白带、不新造卧蚕或改变眼睛大小", "自然深棕原眉弧毛流，眉头透气，只补空隙，不画平直块眉", "低饱和桃米缎光在本人外侧高颧小铺，与下睑细光之间留出自然皮肤，不连接成眼下腮红", "玫米色薄亮泽沿原唇缘完整着色，底色与细光泽均可见，不扩唇、不只涂透明油"],
    hair: "low-chignon", colors: ["#cabb9f", "#bd9484", "#a47b7b"], placements: ["softContour"],
    query: "米杏 原有下睑中央细光 灰棕软影 玫米亮唇", international: "beige satin natural aegyo sal central highlight subtle taupe shadow rose beige glossy lips makeup tutorial",
    detail: { base: "本人原肤色薄缎底，毛孔与原标记保留，不把眼下遮成白色大片", linerLash: "棕色极细上根线不外伸，自然分离睫；下睑色只在外侧皮肤，避开泪阜、黏膜和眼球", highlight: "米杏细缎光沿原有中央凸面窄铺，无明确自然落点时只少量局部光，不画下移粗影线或新增鼓包", finish: "下睑中央窄细光、浅灰棕软影、裸上眼皮与玫米亮唇可辨；侧分头发后颈收成低髻并保留两条细弯发", avoid: ["新增夸大卧蚕", "粗白眼下带或粗黑影线", "细光扩到整片眼袋", "低髻变全披发或头顶丸子"] }, sources: [],
    subject: "fictional adult East Asian woman age 34, long oval face, balanced cheeks, medium-light beige skin, dark side-parted low chignon" },
  { id: "soft-brown-open-gradient", name: "柔棕睁眼渐层", english: "SOFT BROWN OPEN GRADIENT", group: "natural", palette: "neutral", intensity: 2, primaryFocus: "eyes",
    description: "柔棕从上睫根向上渐淡，外三分之一略深，睁眼仍可见窄棕色层；不画新褶皱，配杏玫颊、玫棕柔哑唇与肩长帘式层次发。",
    occasions: ["daily", "work", "date", "camera"], tags: ["睫根向上渐层", "睁眼复查", "不画假眼窝", "肩长帘式层次"],
    targets: ["哑光可可柔棕集中本人上睫根及外三分之一，向上渐淡为米棕，睁眼可见窄棕层并在眉下保留皮肤；下根仅外三分之一极浅米棕、中央内半裸肤，不画新褶皱、截断线、粗黑翼或满眼烟熏", "自然灰棕透气毛流眉，保留原眉峰与眉尾，不抬眉换骨相", "低饱和杏玫柔缎在本人高颧小铺，不扫成眼下色带，不加深偏瘦凹陷", "玫棕柔哑光在原唇缘内完整着色，原唇峰与细纹保持，不叠亮泽唇油"],
    hair: "curtain-layers", colors: ["#8b705c", "#bd8b83", "#a26a65"], placements: ["outerBlend", "softContour"],
    query: "柔棕 睫根向上渐层 睁眼可见 玫棕柔哑唇", international: "soft brown matte lash root upward gradient open eye visible lid rose brown soft matte lips makeup tutorial",
    detail: { base: "本人原肤色半哑薄底与局部遮瑕，保留面颈过渡和皮肤细节，不漂白或整体压暗", linerLash: "棕色细上根线与自然分离睫保留；深棕只是睫根窄层和外三分之一，中央不盖成粗线，眼角坐标不移动", highlight: "眼皮以柔哑棕渐层为主，不用亮白或银色眼皮代替，颧骨反光克制", finish: "睁眼有根部稍深、上缘渐淡的棕层，眉下留白、玫棕柔哑唇与肩长帘式披发同时可见", avoid: ["画新双眼皮或深眼窝", "大片黑翼替代柔棕渐层", "玫棕柔哑唇变亮唇", "肩长帘式披发变盘发或短波波头"] }, sources: [],
    subject: "fictional adult East Asian woman age 29, softly square face, moderately full cheeks, light-medium neutral beige skin, small visible upper lid area, shoulder-length dark curtain layers" },
];
