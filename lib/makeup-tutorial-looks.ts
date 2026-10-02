import type { TrendRecipe } from "./makeup-trends.ts";

export const TUTORIAL_LOOK_RECIPES: TrendRecipe[] = [
  { id: "burgundy-metallic-wing", name: "酒红金属细翼", english: "BURGUNDY METALLIC WING", group: "defined", palette: "cool", intensity: 2,
    primaryFocus: "eyes", description: "金属酒红只沿上根形成短细翼，可可裸眼与玫棕柔哑唇留白；主体收成侧分低发髻。",
    occasions: ["daily", "date", "camera", "evening"], tags: ["金属酒红眼线", "短细翼", "玫棕柔哑唇", "侧分低发髻"],
    targets: ["金属酒红缎光细线仅沿本人上睫根中外段形成短细翼，活动眼皮可可哑光留白，下根自然棕；不是酒红满眼影，不用大黑翼遮住酒红线", "深棕透气毛流眉，原眉峰与位置保留", "灰玫棕细腻缎光在本人上颧骨短弧柔化，原皮肤透出，不涂全脸红棕底", "玫棕柔哑光沿本人原唇缘完整着色，原唇纹保留，不叠漆光或透明油唇"],
    hair: "low-chignon", colors: ["#783849", "#a16971", "#965e67"], placements: ["outerBlend", "softContour"],
    query: "金属酒红细眼线 短翼 玫棕哑光唇", international: "metallic burgundy fine eyeliner short wing rose brown matte lips full face makeup tutorial",
    detail: { base: "本人原肤色柔缎薄底，保留皮肤纹理和面颈色差，不漂浅或压暗肤色", linerLash: "酒红金属色仅上根短细线，使用眼周适用产品，首层稳定后沿同线局部补色；自然睫毛不盖住线条", highlight: "金属反光只在酒红线，眼皮可可柔哑，颧骨克制缎光，不借全图曝光或金色滤镜", finish: "酒红金属细翼、可可裸眼与玫棕柔哑唇分别可辨；后颈低发髻已收束，保留少量耳前弯发", avoid: ["酒红满眼烟熏", "黑翼遮盖酒红", "玫棕唇变漆光", "低发髻变全披发"] }, sources: [],
    subject: "fictional adult woman age 40, naturally deep dark brown complexion, full cheeks, low nape chignon" },
  { id: "copper-navy-halves", name: "铜蓝内外分区", english: "COPPER NAVY HALVES", group: "creative", palette: "neutral", intensity: 3,
    primaryFocus: "eyes", description: "同一上眼皮内铜缎光、外藏蓝哑光，窄接缝保留两色；陶土颊与玫棕缎唇搭配自然小束紧卷。",
    occasions: ["camera", "evening"], tags: ["内铜外藏蓝", "上眼皮双色", "玫棕缎唇", "自然紧卷"],
    targets: ["本人活动上眼皮内半段铜色缎光、外半段藏蓝哑光，中间窄接缝柔化但两色清楚；下根仅自然棕窄边，不变成上铜下蓝、不加蓝下眼袋或大黑翼", "深棕原眉型毛流，眉头透气，原眉峰不变", "低饱和陶土缎光在本人上颧骨斜向受控柔化，保留原皮肤，不形成整脸古铜滤镜", "灰玫棕缎光沿原唇缘完整着色，色相与细腻反光保留，不涂乳白裸唇或透明油唇"],
    hair: "defined-coils", colors: ["#9f603f", "#a86550", "#9b676b"], placements: ["lift", "outerBlend", "softContour"],
    query: "上眼皮内铜外藏蓝 双色分区 玫棕缎光唇", international: "copper inner navy outer upper lid two color eyeshadow rose brown satin lips full face makeup tutorial",
    detail: { base: "本人原肤色柔缎薄底，保留面颈色差和毛孔，不漂浅深肤色", linerLash: "自然分离黑棕睫与细棕根线，上眼皮内外两色不借到下根；不能靠巨大黑翼或假睫代替藏蓝色区", highlight: "铜色为内半上眼皮局部缎光，外藏蓝保持哑光，不增全脸金属、银色眼头或蓝色下根", finish: "内铜外藏蓝同在上眼皮，下根棕、陶土颊与玫棕缎唇各自可辨；从根到梢的小束紧卷保留", avoid: ["上下分色代替内外分色", "两色混成单一灰蓝", "蓝下眼袋", "把紧卷默认拉直或换成大S卷"] }, sources: [],
    subject: "fictional adult woman age 34, natural deep chocolate brown complexion, balanced cheeks, shoulder grazing defined small coils" },
];
