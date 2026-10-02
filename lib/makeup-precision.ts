import type { TrendRecipe } from "./makeup-trends.ts";

// Original authored techniques, not a popularity ranking or identity label.
export const PRECISION_RECIPES: TrendRecipe[] = [
  { id: "olive-fine-wing", name: "橄榄细翼", english: "OLIVE FINE WING", group: "defined", palette: "warm", intensity: 2,
    primaryFocus: "eyes", description: "橄榄卡其细根线与短翼保持局部绿色，上眼皮可可留白；杏茶棕缎唇配轻盈下颌短发。",
    occasions: ["daily", "date", "camera"], tags: ["橄榄细眼线", "短翼", "杏茶缎唇", "下颌短发"],
    targets: ["橄榄卡其绿缎光细线紧贴本人上睫毛根，外段收成短细翼；活动眼皮可可哑光留白，下根自然棕，不铺满绿色眼影、不以黑翼盖住绿线", "深棕自然毛流眉，眉头透气、原眉峰与位置保留", "暖杏棕细腻缎光腮红在本人上颧骨短弧柔化，原肤色透出，不把整脸画成橘色或古铜底", "杏茶棕缎光沿本人原唇缘完整着色，色彩与细微反光都可辨，不替换成粉裸唇、正红唇或透明油唇"],
    hair: "air-bob", colors: ["#60653b", "#ad795a", "#a26d50"], placements: ["outerBlend", "softContour"],
    query: "橄榄卡其细眼线 短翼 杏茶棕缎光唇", international: "olive khaki fine eyeliner short wing apricot tea brown satin lips full face makeup tutorial",
    detail: { base: "原肤色柔缎薄底，毛孔与面颈深浅保持，不漂浅深肤色", linerLash: "橄榄短细翼依本人上根定位，自然分离睫毛不遮绿线；不进入眼球或黏膜", highlight: "橄榄缎光仅在线条，颧骨反光克制，不新增金色满眼", finish: "局部橄榄绿根线、可可裸眼、杏茶缎唇可区分；下颌至颈部之间的空气感短发明确", avoid: ["绿色满眼影", "黑翼覆盖绿线", "短发变长发", "全图调色代替局部妆色"] }, sources: [],
    subject: "fictional adult woman age 38, naturally dark rich chocolate brown complexion, full cheeks, airy chin-length dark bob" },
  { id: "cobalt-upper-mascara", name: "钴蓝上睫", english: "COBALT UPPER MASCARA", group: "creative", palette: "cool", intensity: 2,
    primaryFocus: "eyes", description: "钴蓝色只着在上睫毛根到梢，灰棕裸眼与灰玫柔哑唇留白；搭配松弛低马尾。",
    occasions: ["daily", "date", "camera"], tags: ["钴蓝睫毛膏", "上睫毛", "裸眼", "低马尾"],
    targets: ["钴蓝色睫毛膏沿本人实际上睫毛根到梢逐根着色、外段清楚，原有数量长度保持；活动眼皮灰棕哑光留白、棕细根线，下睫自然棕，不涂蓝色眼影或蓝眼线、不把钴蓝放下睫毛", "深棕自然毛流眉，原眉型、眉骨与眉间距不变", "低饱和灰玫粉在本人颧骨中段横向柔化，原皮肤透出，不叠浓紫或橘色", "灰玫米色柔哑光沿原唇缘完整薄着色，唇纹保留，不替换成漆光或透明唇油"],
    hair: "low-pony", colors: ["#315aba", "#b07a89", "#996c75"], placements: ["horizontal", "softContour"],
    query: "钴蓝上睫毛膏 灰棕裸眼 灰玫柔哑唇", international: "cobalt blue upper lash mascara bare taupe eyes dusty rose matte lips full face makeup tutorial",
    detail: { base: "本人原肤色半哑薄底，保留纹理，不用全图冷色滤镜", linerLash: "蓝色仅上睫毛，上根棕细线，下睫棕；依本人原睫毛逐根分开，不凭空增加浓密长假睫", highlight: "眼皮哑光留白，不以蓝金属眼影替代睫毛色彩", finish: "钴蓝上睫根梢、自然棕下睫与灰棕眼皮互不借色；后颈低马尾主体可辨", avoid: ["钴蓝眼影替代睫毛膏", "蓝色上下睫全部染色", "放大眼睛或加厚假睫", "低马尾变高马尾或全披发"] }, sources: [],
    subject: "fictional adult woman age 32, natural medium neutral brown complexion, balanced cheeks, dark relaxed low ponytail" },
];
