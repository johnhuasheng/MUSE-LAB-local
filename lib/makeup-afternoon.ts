import type { TrendRecipe } from "./makeup-trends.ts";

// Original art direction: different placement techniques, not a popularity list.
export const AFTERNOON_RECIPES: TrendRecipe[] = [
  {
    id: "cobalt-white-stack", name: "蓝白叠翼", english: "COBALT WHITE STACK", group: "creative", palette: "cool", intensity: 3,
    description: "钴蓝贴根短翼上缘紧贴象牙白细线，形成蓝白两层叠翼；不是浮空线、整片蓝眼影或两色混成浅蓝。",
    occasions: ["camera", "evening"], tags: ["蓝白双色眼线", "上下叠翼", "玫裸雾唇"],
    targets: ["活动眼皮裸米哑光留白，钴蓝实色窄线贴上睫毛根外半段形成短翼；象牙白更细的线紧贴蓝线上缘，两色接边但不混色，蓝在下白在上，每眼两层短翼同时可见；不画成浮空眼窝线或整片蓝眼影", "冷灰棕轻毛流眉，保持原眉峰和眉间距，不漂白眉毛", "低饱和灰玫腮红沿颧骨中外段短弧柔化，眼线为主重点，不用蓝色腮红", "中性玫裸柔哑光唇完整填色，沿原唇缘保留唇峰，不涂成白唇或漆亮唇"],
    hair: "sleek-side", colors: ["#2358b8", "#b38b98", "#a77c87"], placements: ["outerBlend", "softContour"],
    query: "钴蓝象牙白双色叠层眼线 蓝白短翼 玫裸哑光唇", international: "cobalt blue white stacked double eyeliner nude rose matte lips full face makeup tutorial",
    detail: { base: "薄层半哑光均匀底妆，保留原肤色毛孔，眼尾适度定妆便于两层边界清楚", linerLash: "先窄钴蓝贴根线，再沿上缘画更细象牙白线；每层干透再叠，黑棕自然睫毛不遮住白线，禁用粗长翼移动眼角", highlight: "眼皮不加蓝银珠光，内角透明微光，颧骨极少缎光，不改变环境色温", finish: "蓝下白上两层相接、短翼与裸眼皮留白都可辨；玫裸唇保持哑光", avoid: ["两色混成浅蓝单线", "白线浮到眼窝远离蓝线", "蓝色铺满眼皮或复制模特眼形"] }, sources: [],
    subject: "fictional adult East Asian woman age 31, diamond face with softly lean natural cheeks, medium neutral skin, no celebrity likeness",
  },
  {
    id: "rust-lower-lash", name: "赭红下睫", english: "RUST LOWER LASH", group: "soft", palette: "warm", intensity: 2,
    description: "赭红只着色根根分开的下睫毛，上睫仍棕黑，裸米眼皮搭配杏玫颊和砖茶染唇；不是红色眼袋或全眼红睫。",
    occasions: ["daily", "date", "camera"], tags: ["赭红下睫毛膏", "上下睫双色", "砖茶染唇"],
    targets: ["裸米哑光活动眼皮，棕黑短上根线与自然上睫；赭红砖红仅刷本人下睫毛，逐根分开、外半段稍清楚，皮肤与黏膜保持原色，不在下眼皮铺红影，不把上睫毛也染红", "暖中性棕疏松毛流眉，原眉头透明感与眉峰保留", "低饱和杏玫乳霜腮红在颧骨中段短弧薄叠，鼻梁与下眼睑留白，不把赭红睫毛色扩成红眼袋", "砖茶红半透染唇保留原唇纹，唇心底色可辨、边缘柔化但不扩唇，不涂成深色全覆盖哑光唇"],
    hair: "curtain-layers", colors: ["#a34a37", "#c59383", "#b46250"], placements: ["centerFocus", "horizontal", "softContour"],
    query: "赭红砖红下睫毛膏 棕黑上睫 砖茶半透染唇", international: "rust brick red lower lash mascara brown black upper lashes brick red stained lips makeup tutorial",
    detail: { base: "柔缎薄底保留肤色纹理，眼下轻定妆防转印，不用厚遮瑕消除真实眼周结构", linerLash: "上睫棕黑、下睫赭红，每根下睫可分辨；使用眼周适用有色睫毛膏，不用唇膏染睫或虚构加长下睫", highlight: "眼皮主体哑光米色，内角透明缎光；面颊少量自然润光，红色只在睫毛而非眼下皮肤", finish: "上棕黑与下赭红清楚分区，真实下睫数量和长度保留，砖茶唇呈半透染色而非漆亮全覆盖", avoid: ["上睫也变赭红", "红色涂在眼下皮肤成为眼袋", "添加不真实的长密下睫或红色黏膜"] }, sources: [],
    subject: "fictional adult South Asian woman age 32, rounded face with naturally full cheeks, medium warm brown skin, clearly visible natural individual lower eyelashes, no celebrity likeness",
  },
];
