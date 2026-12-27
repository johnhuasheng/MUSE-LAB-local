import test from "node:test";
import assert from "node:assert/strict";
import { automaticOutlineEvidence, resolveFaceShape, FACE_SHAPE_PROFILES } from "../lib/face-shape-fit.ts";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, rankMakeupStyles } from "../lib/makeup-catalog.ts";
import { createRecommendationPlan, matchesRecommendationPreferences } from "../lib/recommendation-plan.ts";
import { diverseRecommendations } from "../lib/makeup-match.ts";
import { makeupTutorialTargets } from "../lib/makeup-tutorial-targets.ts";

const metrics = { faceRatio: 1.2, jawRatio: .766, templeRatio: .851, eyeSpacing: .22, eyeSpan: .2, lowerFace: .38, mouthWidth: .38, noseWidth: .2, lipFullness: .1 };

test("系统展示七类自动轮廓结果与实际依据，稳定候选自动使用、不需要先手动选择", () => {
  const shapes = { round: { faceRatio: 1.1, jawRatio: .7, templeRatio: .9 }, square: { jawRatio: .86, templeRatio: .9 }, oval: { jawRatio: .778, templeRatio: .857 }, long: { faceRatio: 1.4 }, heart: { jawRatio: .66, templeRatio: .94 }, diamond: { jawRatio: .66, templeRatio: .8 }, pear: { jawRatio: .86, templeRatio: .8 } };
  for (const [id, values] of Object.entries(shapes)) {
    const evidence = automaticOutlineEvidence({ ...metrics, ...values });
    assert.equal(evidence.stable, true, id);
    assert.deepEqual(evidence.candidates, [id]);
    assert.ok(evidence.title.includes(FACE_SHAPE_PROFILES.find(profile => profile.id === id).label));
    assert.match(evidence.basis.join(""), /纵横比例|下颌横向/);
    assert.equal(resolveFaceShape({ ...metrics, ...values }), id);
    assert.doesNotMatch(evidence.title, /\d+%/); // No made-up confidence.
  }
});

test("分界自动给主候选及相邻轮廓而不强判，受限照片不冒充识别成功", () => {
  const mixed = automaticOutlineEvidence({ ...metrics, faceRatio: 1.27 });
  assert.equal(mixed.stable, false);
  assert.ok(mixed.candidates.length >= 2);
  assert.match(mixed.title, /之间/);
  assert.equal(resolveFaceShape({ ...metrics, faceRatio: 1.27 }), null);
  assert.deepEqual(automaticOutlineEvidence(metrics, false).candidates, []);
  assert.deepEqual(automaticOutlineEvidence({ ...metrics, faceRatio: NaN }).candidates, []);
});

test("优先建议先符合明确场合浓淡色调重点，脸型和手动饱满度不能压过这些条件", () => {
  for (const occasion of ["daily", "work", "date", "camera", "evening"]) for (const intensity of ["light", "balanced", "bold"]) for (const palette of ["any", "warm", "cool", "neutral"]) for (const focus of ["auto", "eyes", "lips", "cheeks", "balanced"]) {
    const preferences = { ...DEFAULT_PREFERENCES, occasion, intensity, palette };
    const context = { focus, geometryReliable: true };
    const ranked = rankMakeupStyles(metrics, preferences, MAKEUP_STYLES, "oval", "lean", context);
    const plan = createRecommendationPlan(ranked, preferences, context);
    assert.equal(plan.eligibleCount, ranked.filter(style => matchesRecommendationPreferences(style, preferences, context)).length);
    assert.ok(plan.styles.length <= 3);
    assert.ok(plan.styles.every(style => matchesRecommendationPreferences(style, preferences, context)));
    assert.equal(ranked.length, MAKEUP_STYLES.length); // Catalog/self-selection intact.
    if (plan.eligibleCount) assert.equal(plan.styles[0].id, ranked.find(style => matchesRecommendationPreferences(style, preferences, context)).id);
  }
});

test("没有完全符合的款不乱补三张，只有一款就展示一款，保留自选与原配方", () => {
  const wrong = rankMakeupStyles(metrics, DEFAULT_PREFERENCES).filter(style => style.intensity === 3);
  assert.deepEqual(createRecommendationPlan(wrong, DEFAULT_PREFERENCES).styles, []);
  assert.equal(createRecommendationPlan(wrong, DEFAULT_PREFERENCES).empty, true);
  const eligible = rankMakeupStyles(metrics, DEFAULT_PREFERENCES).filter(style => matchesRecommendationPreferences(style, DEFAULT_PREFERENCES));
  const frozen = JSON.stringify(eligible);
  assert.equal(createRecommendationPlan(eligible.slice(0, 1), DEFAULT_PREFERENCES).styles.length, 1);
  assert.equal(createRecommendationPlan(eligible, DEFAULT_PREFERENCES, {}, 0).styles.length, 0);
  assert.equal(createRecommendationPlan(eligible, DEFAULT_PREFERENCES, {}, 1).styles.length, 1);
  assert.equal(JSON.stringify(eligible), frozen);
});

test("候选多样性按眼妆颜色技法与唇色质地，不按模特长相或同一组标签挑三款", () => {
  const style = id => MAKEUP_STYLES.find(item => item.id === id);
  const one = { ...style("milk-tea-rose"), ruleScore: 12 };
  const sameRecipe = { ...one, name: "重复测试配方", ruleScore: 11.9 };
  const two = { ...style("rosy-clean"), ruleScore: 11.7 };
  const three = { ...style("vintage-red"), ruleScore: 11.6 };
  const selected = diverseRecommendations([one, sameRecipe, two, three]);
  assert.equal(selected[0].id, one.id);
  assert.deepEqual(selected.slice(1).map(item => item.id).sort(), [two.id, three.id].sort());
  assert.equal(diverseRecommendations([one, two], 1).length, 1);
  assert.equal(diverseRecommendations([one, two], 0).length, 0);
  const signature = item => { const brief = makeupTutorialTargets(item.id); return [brief.eyeColor.query, brief.eyeTechniqueId, brief.lipColor.query, brief.lipFinishId].join("/"); };
  assert.equal(new Set(selected.map(signature)).size, 3);
});
