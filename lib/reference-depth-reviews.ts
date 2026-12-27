import type { ComplexionDepth } from './photo-complexion.ts';

// Human visual correction of the EXISTING reference photographs, 2026-10-02.
// The original pixel samples remain untouched. No ethnicity, prompts, names,
// or background brightness are used as labels. These are browsing groups,
// NOT skin truth / scientific annotations. No very-deep image is invented.
export const REFERENCE_DEPTH_REVIEWS: Record<string, ComplexionDepth | 'unknown'> = {
  'espresso-matte': 'deep', 'grey-office': 'deep', 'lavender-milk': 'deep',
  'hollywood-ruby': 'deep', 'sixties-mod': 'deep', 'denim-wash': 'deep',
  'teal-gradient': 'deep', 'lemon-yellow': 'deep', 'silver-thread': 'deep',
  'champagne-half-cut': 'deep', 'amber-plum-split': 'deep',
  'plum-root-cinnamon': 'deep', 'caramel-inner-glow': 'deep',
  'peach-rose-dual-blush': 'deep', 'silver-rose-lower': 'deep',
  'petrol-lower-smudge': 'deep', 'copper-vermilion-line': 'deep',
  'olive-fine-wing': 'deep', 'burgundy-metallic-wing': 'deep', 'copper-navy-halves': 'deep',
  'amber-gold': 'medium', 'ginger-carrot': 'medium', 'apricot-drape': 'medium',
  'terracotta-dots': 'medium', 'ivory-double-wing': 'medium',
  'stained-glass-berry': 'medium', 'oxblood-velvet': 'medium', 'cherry-halo': 'medium',
  'mint-liner': 'medium', 'magenta-halo': 'medium', 'muted-plum-cheeks': 'medium',
  'cobalt-upper-mascara': 'medium', 'blackberry-blurred-lip': 'medium',
  'editorial-blue': 'light', 'french-berry': 'light', 'grunge-kohl': 'light-medium',
  'grapefruit-fine-spark': 'light', 'rose-lower-lip-glow': 'light',
  'bronze-terra': 'unknown',
  // 2026-10-04: visually reviewed the six actual WebP outputs in neutral light.
  // These approximate browsing bins are not real undertone or ethnicity labels.
  'ea-office-taupe': 'light-medium', 'ea-soft-cat': 'light-medium',
  'ea-hongkong-red': 'medium', 'ea-apricot-bob': 'light',
  'ea-rose-bridal': 'light-medium', 'ea-smoky-mono': 'medium',
};
export const REFERENCE_DEPTH_REVIEW_DATE = '2026-10-04';
