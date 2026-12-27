import test from 'node:test';
import assert from 'node:assert/strict';
import { MAKEUP_STYLES } from '../lib/makeup-catalog.ts';
import { EASTASIA_REFERENCE_VARIANTS } from '../lib/eastasia-reference-variants.ts';
import { makeupTutorialTargets } from '../lib/makeup-tutorial-targets.ts';
import { groupCatalogFamilies } from '../lib/catalog-families.ts';
import { createLookLearning, learningSearchLinks } from '../lib/look-learning.ts';
import { validTutorialPlan } from '../lib/tutorial-plan.ts';
import { diverseRecommendations } from '../lib/makeup-match.ts';
import { personalEyeTechniqueFit } from '../lib/eye-technique-fit.ts';
import { verifiedMethodsFor, VERIFIED_TUTORIAL_SOURCES } from '../lib/verified-tutorial-sources.ts';
const get = id => MAKEUP_STYLES.find(style => style.id === id);
const metrics = { faceRatio: 1.2, lowerFace: .36, eyeSpacing: .25, eyeSpan: .2, noseWidth: .2, mouthWidth: .38, lipFullness: .15, jawRatio: .74 };
test('新增人物参考保留原配方和发型，教程范围继承且人物版本归入同组', () => {
  for (const variant of EASTASIA_REFERENCE_VARIANTS) {
    const style = get(variant.id), base = get(variant.baseId);
    assert.ok(style); assert.equal(style.referenceBaseId, base.id);
    assert.deepEqual(style.steps, base.steps);
    assert.deepEqual(makeupTutorialTargets(style.id), makeupTutorialTargets(base.id));
    assert.equal(groupCatalogFamilies([base, style]).length, 1);
    const learning = createLookLearning(style);
    assert.ok(learning.plans.every(validTutorialPlan), variant.id);
    assert.ok(learning.practice.makeup.length > 4 && learning.practice.hair.length === 3);
    assert.ok(learning.scopes.some(scope => scope.id === 'hair-technique'));
  }
  const catEyes = createLookLearning(get('ea-soft-cat')).scopes.find(scope => scope.id === 'eyes');
  assert.match(catEyes.query, /短上扬猫眼线/);
  assert.ok(catEyes.requiredGroups.some(group => group.includes('上扬眼线')));
  assert.ok(!makeupTutorialTargets('tea-puppy-wing').eyeTechnique.terms.includes('上扬眼线'));
});
test('参考肤色重排后遇到低分项，仍继续寻找后方合格的不同技法', () => {
  const ranked = [get('soft-korean'), get('pink-graphic'), get('cat-eye'), get('ea-office-taupe'), get('rose-lower-lip-glow')].map((style,i) => ({ ...style, ruleScore: [10,1,9,10,9][i] }));
  const selected = diverseRecommendations(ranked);
  assert.equal(selected[0].id, 'soft-korean');
  assert.equal(selected.length, 3);
  assert.ok(!selected.some(style => ['pink-graphic','ea-office-taupe'].includes(style.id)));
  assert.deepEqual(diverseRecommendations([ranked[0], ranked[3]]).map(style => style.id), ['soft-korean']);
});
test('有限眼皮区分短根线与截断，可靠眼距只调整对应施工范围', () => {
  const limited = { eyelid: 'limited', geometryReliable: true };
  assert.ok(personalEyeTechniqueFit(get('tea-puppy-wing'),metrics,limited).ruleBonus > personalEyeTechniqueFit(get('champagne-half-cut'),metrics,limited).ruleBonus);
  const narrow = { ...metrics, eyeGapToEyeWidth: .7 };
  assert.ok(personalEyeTechniqueFit(get('pink-inner-corner-veil'),narrow,{}).ruleBonus < 0);
  assert.equal(personalEyeTechniqueFit(get('pink-inner-corner-veil'),narrow,{ geometryReliable:false }).ruleBonus, 0);
  assert.equal(personalEyeTechniqueFit(get('brown-lower-lash-sketch'),narrow,{}).ruleBonus, 0);
});
test('局部来源不冒充整款，低盘发不混入高马尾，外部词正确编码', () => {
  assert.equal(VERIFIED_TUTORIAL_SOURCES.length, 6);
  assert.equal(verifiedMethodsFor('ea-soft-cat','whole','high-pony').length, 0);
  assert.equal(verifiedMethodsFor('ea-soft-cat','hair-technique','high-pony').length, 0);
  assert.ok(verifiedMethodsFor('ea-soft-cat','eyes','high-pony').length > 0);
  for (const source of VERIFIED_TUTORIAL_SOURCES) { assert.match(source.url,/^https:\/\/www\.bilibili\.com\/video\/BV[0-9A-Za-z]{10}\/$/); assert.equal(source.checkedAt,'2026-10-04'); assert.ok(source.limitation.includes('未观看') || source.limitation.includes('尚未')); }
  const links = learningSearchLinks('灰棕 短翼 教程', 'taupe short wing tutorial');
  assert.equal(links.length, 4);
  assert.ok(links.some(link=>link.label==='抖音' && decodeURIComponent(link.url).includes('灰棕 短翼 教程')));
  assert.ok(links.some(link=>link.label==='YouTube' && new URL(link.url).searchParams.get('search_query')==='taupe short wing tutorial'));
});
