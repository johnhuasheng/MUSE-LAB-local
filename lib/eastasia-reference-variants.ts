// Independent fictional portraits of existing recipes. A portrait variant is
// not counted as a newly invented makeup technique or a user's ancestry label.
export const EASTASIA_REFERENCE_VARIANTS = [
  { id: 'ea-office-taupe', baseId: 'soft-korean', name: '韩系柔雾 · 东亚通勤参考' },
  { id: 'ea-soft-cat', baseId: 'cat-eye', name: '猫系上扬 · 东亚高马尾参考' },
  { id: 'ea-hongkong-red', baseId: 'retro-hongkong', name: '港风浓颜 · 东亚砖红参考' },
  { id: 'ea-apricot-bob', baseId: 'japanese-apricot', name: '日系杏茶 · 东亚短发参考' },
  { id: 'ea-rose-bridal', baseId: 'bridal-rose', name: '玫金新娘 · 东亚盘发参考' },
  { id: 'ea-smoky-mono', baseId: 'cool-smoky', name: '冷调烟灰 · 东亚柔烟参考' },
] as const;
export function canonicalReferenceId(id?: string) {
  return EASTASIA_REFERENCE_VARIANTS.find(item => item.id === id)?.baseId || id;
}
