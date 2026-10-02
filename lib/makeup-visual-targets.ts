export type MakeupVisualTarget = { region: string; target: string };
export type MakeupVisualRecipe = {
  id?: string;
  description?: string;
  tags?: string[];
  visualTargets?: [string, string, string, string];
};

// One colour/texture brief is shared by the on-page advice and the image prompt.
// These are art-direction targets, not measured traits or suitability scores.
const LEGACY_TARGETS: Record<string, string[]> = {
  "clean-skin": ["浅米棕眼窝与干净睫毛根线，避免烟熏范围", "原生眉形与分明毛流，不画成另一人的眉骨", "低饱和裸粉腮红柔化边界，不覆盖整张脸", "自然裸粉缎光唇，沿原唇形均匀着色而不丰唇"],
  "rosy-clean": ["低饱和冷玫瑰眼影，眼尾灰棕收束并轻呼应下眼睑", "灰棕毛流眉，保持本人的眉峰和位置", "玫瑰腮红集中面中并横向柔化，呈现清透玫瑰而非暖橘", "莓玫瑰色透亮唇，色调与眼颊一致，不继续沿用原图的橘粉唇色"],
  "peach-glow": ["杏桃眼影与暖棕睫毛根层次，眼球中央少量柔光", "自然浅棕毛流眉，保留眉形", "杏桃到珊瑚的柔光腮红，边缘晕开但色相可辨认", "珊瑚桃色缎光唇，保留唇形，不用冷紫替代"],
  "latte-cocoa": ["米棕过渡、可可棕眼尾与睫毛根三层眼妆，不能只涂全图棕色滤镜", "中性棕毛流眉，眉尾清晰但不改骨相", "奶茶暖棕腮红与颧骨下方柔和阴影，避免日晒橘红范围", "奶茶玫瑰或可可豆沙缎光唇，有清楚唇色而不扩大嘴唇"],
  "bronze-terra": ["可辨认的铜棕眼窝层次；铜金珠光在活动眼皮中央；深暖棕压眼尾和睫毛根，下眼睑呼应棕调。珠光是局部妆面，不是整体改光", "自然棕色毛流眉，保持原眉形，避免把眉骨画成参考人物", "陶土橘棕腮红横向连接两侧颧骨，颧骨下方有柔和古铜粉过渡；必须能看出陶土与原粉色腮红的区别，不把整张脸或身体晒黑", "肉桂棕到焦糖棕缎光唇，沿原唇形完整着色；替换原橘粉唇色，不只薄叠一层透明唇油"],
  "vintage-red": ["干净米棕眼窝、贴根精细眼线与克制眼尾层次，不抢红唇重点", "自然棕眉与清晰眉尾，不增加原眉骨高度", "克制低饱和玫瑰腮红，避免大片日晒腮红", "清晰完整的复古红唇，保持原唇峰与唇形；不是淡粉或棕色唇油"],
  "cool-smoky": ["灰紫过渡、炭棕睫毛根与外眼尾烟熏层次，下眼睑有灰棕呼应；不能只换成棕色日常眼影", "中性偏冷棕眉，保留原眉形", "低饱和冷玫瑰腮红，让眼部成为重点", "冷豆沙到灰玫瑰雾面唇，不使用暖橘亮面唇"],
  "lilac-liner": ["可辨认的紫灰眼影与深紫细眼线，眼球中央少量紫雾珠光，不能退回普通棕色眼妆", "原眉形与干净灰棕毛流", "低饱和冷玫瑰腮红，不与眼妆争夺重点", "豆沙紫缎光唇，统一冷紫色相而不改原唇形"],
};

export function getMakeupVisualTargets(style: MakeupVisualRecipe): MakeupVisualTarget[] {
  const tags = style.tags || [];
  const targets = style.visualTargets || LEGACY_TARGETS[style.id || ""] || [style.description || "按所选方案完成眼妆", "保持本人的眉形", `参考${tags.join("、") || "所选风格"}调整腮红`, "保持原唇形并使用所选风格唇色"];
  return targets.map((target, index) => ({ region: ["眼妆", "眉妆", "腮红与修饰", "唇妆"][index], target }));
}
