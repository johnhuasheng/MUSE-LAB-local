import type { TrendRecipe } from "./makeup-trends.ts";

// Original technique-led additions, not a popularity ranking. The fictional
// subject is reference art direction only and never enters user edit prompts.
export const NOON_THIRD_RECIPES: TrendRecipe[] = [
  {
    id: "graphite-glaze", name: "铁灰湿烟", english: "GRAPHITE GLAZE", group: "creative", palette: "cool", intensity: 3,
    description: "炭灰柔烟熏与活动眼皮透明湿光叠层，外眼窝仍哑光；不是银色金属或普通干雾烟熏。",
    occasions: ["camera", "evening"], tags: ["炭灰眼影", "湿光烟熏", "冷豆沙雾唇"],
    targets: ["炭灰在上根部与外眼尾柔烟熏，眼窝上缘灰米哑光柔化；活动眼皮中央有透明眼用光泽形成湿亮反射，仍看得见下面的炭灰，不加银粉或大亮片，不让湿光溢到眉骨与眼下", "冷灰棕毛流眉，保持原眉弧与眉间距", "低饱和灰玫腮红沿颧骨上缘短弧柔散，面颊半哑光，不把眼皮湿光扩到整脸", "冷豆沙柔哑光唇沿原唇缘完整着色，与湿光眼皮形成质地对比，不加透明唇油"],
    hair: "low-chignon", colors: ["#4a4b51", "#b08c99", "#986d81"], placements: ["softContour", "outerBlend"],
    query: "炭灰湿光烟熏妆 glossy smoky eye 冷豆沙哑光唇", international: "charcoal glossy smoky eye dusty rose matte lips full face makeup tutorial",
    detail: { base: "薄层半哑光底妆，保留原肤色毛孔，T区与眼下克制光泽", linerLash: "炭灰黑窄根线融入烟熏，棕黑自然睫毛，光泽仅用眼周适用产品，不把唇油当眼用产品", highlight: "透明湿光限活动眼皮中央，外眼窝仍柔哑光；颧骨只留少量自然缎光", finish: "炭灰烟熏底色、中央透明湿反射、外缘哑光与豆沙雾唇四种关系可辨", avoid: ["银色金属替代透明湿光", "整眼干雾烟熏没有湿反射", "全脸汗水油光或改变摄影光"] }, sources: [],
    subject: "fictional adult East Asian woman age 34, square face with gently lean natural cheeks, light-medium neutral skin, no celebrity likeness",
  },
  {
    id: "terracotta-dots", name: "赤陶点线", english: "TERRACOTTA DOTS", group: "creative", palette: "warm", intensity: 2,
    description: "裸米留白眼皮与外下根旁三枚赤陶哑光小圆点，搭配克制杏玫颊和肉桂缎唇；不是雀斑或水钻。",
    occasions: ["date", "camera", "evening"], tags: ["赤陶点状眼线", "三点留白", "肉桂缎唇"],
    targets: ["裸米哑光活动眼皮、深棕细上根线；每只眼下睫毛根外半段紧邻皮肤上画三枚间隔清楚的赤陶砖红哑光小圆点，外点略小，点与点之间保留皮肤，不落进眼球或黏膜，不连成色块或横向红眼袋", "自然中性棕毛流眉，保留原眉峰，不画实心粗眉", "低饱和杏玫腮红集中颧骨中内侧向外柔化，鼻梁留白，不额外添加脸颊雀斑", "肉桂焦糖棕缎光唇沿原唇缘完整填色，底色可辨，光泽不溢出唇缘，不变大红或冷紫唇"],
    hair: "high-pony", colors: ["#b44c39", "#c39686", "#a5755c"], placements: ["centerFocus", "softContour", "innerLight"],
    query: "赤陶砖红点状眼线 三点留白妆 肉桂缎光唇", international: "terracotta brick red dotted eyeliner cinnamon satin lips full face makeup tutorial",
    detail: { base: "薄层柔缎底妆，保留原肤色纹理，眼下适度定妆便于点线边界清楚", linerLash: "棕黑上根线短细，自然上卷睫毛；赤陶三点是平面眼用彩妆颜料，不是立体珠宝或黏膜上的点", highlight: "眼皮主体哑光米色，仅内角微缎光；点线不加金属闪片", finish: "每眼三枚分离的赤陶哑光圆点、裸眼皮与肉桂缎唇同时可见", avoid: ["水钻珍珠或金属贴片", "把圆点铺满脸颊当雀斑", "画成连续红下眼线或红眼袋"] }, sources: [],
    subject: "fictional adult Black woman age 30, rounded face with naturally full cheeks, medium-deep warm skin, no celebrity likeness",
  },
];
