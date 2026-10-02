import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, rankMakeupStyles } from "../lib/makeup-catalog.ts";
import { FACE_SHAPE_PROFILES } from "../lib/face-shape-fit.ts";
import { FACE_FULLNESS_PROFILES, combineFaceFit } from "../lib/face-fullness-fit.ts";
import { createPersonalizedMakeup } from "../lib/personalized-makeup.ts";
import { createBeautyAdvice } from "../lib/beauty-advice.ts";
import { styleEmphasis, additionalMatchEvidence } from "../lib/makeup-match.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan, getMakeupVisualTargets } = await import("../lib/chatgpt-makeup-plan.ts");
const metrics = { faceRatio: 1.2, lowerFace: .38, eyeSpacing: .25, eyeSpan: .2, noseWidth: .2, mouthWidth: .4, lipFullness: .1, jawRatio: .75 };

test("全部妆容×21种手动布局×入门进阶均保留完整眼眉颊唇，与出图目标共用同源配方", () => {
  for (const style of MAKEUP_STYLES) {
    const targets = getMakeupVisualTargets(style);
    const prompt = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: false, hairDirection: "" });
    assert.deepEqual(prompt.visualTargets, targets, style.id);
    for (const shape of FACE_SHAPE_PROFILES) for (const volume of FACE_FULLNESS_PROFILES) for (const level of ["starter", "advanced"]) {
      const plan = createPersonalizedMakeup(style, metrics, shape.id, volume.id, { eyelid: "limited" }, level);
      const advice = createBeautyAdvice(metrics, style, level, shape.id, volume.id, true, { eyelid: "limited" });
      assert.equal(plan.regions.length, 4);
      assert.deepEqual(plan.regions.map(({ region, target }) => ({ region, target })), targets, `${style.id}/${shape.id}/${volume.id}`);
      for (const target of targets) assert.ok(advice.topics[0].steps.includes(target.target), `${style.id}: ${target.region}`);
      if (["grapefruit-fine-spark", "rose-lower-lip-glow", "apricot-under-eye-blush", "brown-lower-lash-sketch", "pink-inner-corner-veil"].includes(style.id)) assert.ok(advice.topics[0].steps.some(step => step.includes(plan.regions[2].placement)), "bounded high-cheek recipe uses the same personal boundary rather than a conflicting generic template");
      else assert.ok(advice.topics[0].steps.some(step => step.includes(combineFaceFit(shape.id, volume.id).blush)), `${style.id}: original personal layout retained with any recipe-specific regional constraints`);
      assert.match(plan.regions[0].placement, /不扩大眼睛或修改眼皮结构/);
    }
  }
});

test("半截断、彩色睫毛和双调唇按明确技法参与重点匹配，眼皮受限时不给半截断误加轻根线分", () => {
  const find = id => MAKEUP_STYLES.find(item => item.id === id);
  for (const id of ["champagne-half-cut", "burgundy-lash", "petrol-reverse"]) {
    assert.equal(styleEmphasis(find(id)).eyeFocus, true, id);
    assert.ok(additionalMatchEvidence(find(id), metrics, { focus: "eyes" }).reasons.some(note => note.includes("突出眼妆")), id);
  }
  const half = additionalMatchEvidence(find("champagne-half-cut"), metrics, { eyelid: "limited" });
  assert.equal(styleEmphasis(find("champagne-half-cut")).precisionEye, true);
  assert.ok(half.cautions.some(note => note.includes("眼皮露出较少")));
  assert.ok(!half.reasons.some(note => note.includes("短根线")));
  assert.equal(styleEmphasis(find("berry-core-ombre")).lipFocus, true);
  assert.equal(styleEmphasis(find("berry-core-ombre")).eyeFocus, false);
  assert.ok(additionalMatchEvidence(find("berry-core-ombre"), metrics, { focus: "lips" }).reasons.some(note => note.includes("突出唇妆")));
});

test("湿烟与点线按真实技法参与眼妆重点，眼皮受限不套用简单根线加分", () => {
  const find = id => MAKEUP_STYLES.find(item => item.id === id);
  for (const id of ["graphite-glaze", "terracotta-dots"]) {
    assert.equal(styleEmphasis(find(id)).eyeFocus, true);
    assert.ok(additionalMatchEvidence(find(id), metrics, { focus: "eyes" }).reasons.some(note => note.includes("突出眼妆")));
    const fit = additionalMatchEvidence(find(id), metrics, { eyelid: "limited" });
    assert.ok(!fit.reasons.some(note => note.includes("短根线")), id);
  }
  const wet = additionalMatchEvidence(find("graphite-glaze"), metrics, { eyelid: "limited" });
  assert.equal(wet.score, -1); assert.ok(wet.cautions.some(note => note.includes("湿光范围")));
  const dots = additionalMatchEvidence(find("terracotta-dots"), metrics, { eyelid: "limited" });
  assert.equal(dots.score, 0); assert.ok(dots.reasons.some(note => note.includes("分离圆点")));
  for (const shape of FACE_SHAPE_PROFILES) for (const volume of FACE_FULLNESS_PROFILES) {
    const wetPlan = createPersonalizedMakeup(find("graphite-glaze"), metrics, shape.id, volume.id, { eyelid: "limited" });
    assert.match(wetPlan.regions[0].placement, /缩小湿光区域/);
    assert.match(wetPlan.regions[0].placement, /不用银粉/);
    const dotPlan = createPersonalizedMakeup(find("terracotta-dots"), metrics, shape.id, volume.id, { eyelid: "limited" });
    assert.match(dotPlan.regions[0].placement, /点距和大小按本人眼尾可用范围缩放/);
    assert.match(dotPlan.regions[0].placement, /位于下根旁/);
    assert.ok(!dotPlan.regions[0].placement.includes("折线放在"));
  }
});

test("进阶不能把第五项腮红误认为唇妆，施工细节和对应质地完整保留", () => {
  const style = MAKEUP_STYLES.find(item => item.id === "denim-wash");
  const plan = createPersonalizedMakeup(style, metrics, "round", "lean", {}, "advanced");
  assert.ok(plan.steps.includes(style.visualTargets[3]));
  assert.ok(plan.steps.includes(style.detail.linerLash));
  assert.ok(plan.steps.includes(style.detail.highlight));
  assert.ok(plan.steps.includes(style.detail.finish));
  assert.match(plan.regions[2].placement, /凹陷处不叠深色/);
  assert.match(plan.boundary, /不.*最佳妆容/);
});

test("受限照片不随失真比例改变分区位置；手动眼皮与偏好不丢失", () => {
  const style = MAKEUP_STYLES.find(item => item.id === "lilac-liner");
  const context = { geometryReliable: false, focus: "eyes", eyelid: "limited" };
  const first = createPersonalizedMakeup(style, metrics, null, "unspecified", context);
  const second = createPersonalizedMakeup(style, { ...metrics, faceRatio: 1.7, eyeSpacing: .1 }, null, "unspecified", context);
  assert.deepEqual(first, second);
  assert.match(first.regions[2].placement, /证据受限/);
  assert.ok(first.preferenceNotes.some(note => note.includes("突出眼妆")));
  assert.match(first.regions[0].target, /紫灰眼影/);
});

test("自动轮廓待确认时不通过备用比例路径重新套模板，眼部证据和自选风格保留", () => {
  const context = { geometryReliable: true, contourReliable: false, focus: "eyes", eyelid: "open" };
  const firstMetrics = { ...metrics, faceRatio: 1.159, jawRatio: .79, lowerFace: .4 };
  const secondMetrics = { ...metrics, faceRatio: 1.28, jawRatio: .7, lowerFace: .3 };
  const first = rankMakeupStyles(firstMetrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, null, "unspecified", context);
  const second = rankMakeupStyles(secondMetrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, null, "unspecified", context);
  assert.deepEqual(first.map(({ id, ruleScore }) => ({ id, ruleScore })), second.map(({ id, ruleScore }) => ({ id, ruleScore })));
  assert.ok(first.every(style => !/脸长\/宽|下颌宽度相对明显|下半脸纵向占比/.test(style.reasons.join(""))));
  assert.ok(first.some(style => /眼头附近/.test(style.reasons.join(""))));
  assert.ok(first.every(style => style.cautions.some(note => note.includes("自动轮廓尚未确定"))));
  const style = MAKEUP_STYLES.find(item => item.id === "lilac-liner");
  const personal = createPersonalizedMakeup(style, firstMetrics, null, "unspecified", context);
  assert.match(personal.regions[2].placement, /不自动套用相邻候选/);
  assert.ok(personal.preferenceNotes.some(note => /不要根据脸长/.test(note)));
  const advice = createBeautyAdvice(firstMetrics, style, "advanced", null, "unspecified", true, context);
  const otherAdvice = createBeautyAdvice(secondMetrics, style, "advanced", null, "unspecified", true, context);
  assert.deepEqual(advice.topics.slice(1), otherAdvice.topics.slice(1));
  assert.ok(advice.topics.slice(1).every(topic => topic.reason.includes("自动轮廓尚未确定")));
  assert.ok(advice.topics.slice(1).every(topic => !/圆脸|长脸|方脸/.test(topic.searchQuery)));
  const plan = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: true, hairDirection: "自然分缝", hairPresetId: "natural-layers", contourPresetId: "none", placementSteps: personal.preferenceNotes });
  assert.match(plan.prompt, /不额外画鼻影或下颌阴影/);
  assert.match(plan.prompt, /自动轮廓尚未确定/);
  assert.ok(plan.visualTargets.every(target => plan.prompt.includes(target.target)));
  const manual = createPersonalizedMakeup(style, firstMetrics, "long", "lean", { ...context, contourReliable: true });
  assert.match(manual.regions[2].placement, /横向/);
  assert.match(manual.regions[2].placement, /凹陷处不叠深色/);
});

test("自选不匹配场合浓淡色调时明确提示冲突，不暗中改色或禁选", () => {
  const selected = rankMakeupStyles(metrics, { ...DEFAULT_PREFERENCES, occasion: "work", intensity: "light", palette: "warm" }).find(item => item.id === "cool-smoky");
  assert.ok(selected.cautions.some(note => note.includes("常见场景")));
  assert.ok(selected.cautions.some(note => note.includes("浓淡") || note.includes("复刻参考")));
  assert.ok(selected.cautions.some(note => note.includes("与你选择的「偏暖」不同")));
  assert.equal(selected.id, "cool-smoky");
  assert.equal(rankMakeupStyles(metrics, DEFAULT_PREFERENCES).length, MAKEUP_STYLES.length);
  const exactly = rankMakeupStyles(metrics, { ...DEFAULT_PREFERENCES, occasion: "camera", intensity: "bold", palette: "cool" }).find(item => item.id === "cool-smoky");
  assert.ok(!exactly.cautions.some(note => /常见场景|与你选择的|复刻参考/.test(note)));
});
