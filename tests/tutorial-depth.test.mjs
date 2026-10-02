import assert from "node:assert/strict";
import test from "node:test";
import { MAKEUP_STYLES, filterMakeupCatalog, rankMakeupStyles, DEFAULT_PREFERENCES } from "../lib/makeup-catalog.ts";
import { createBeautyAdvice } from "../lib/beauty-advice.ts";
import { createPersonalizedMakeup } from "../lib/personalized-makeup.ts";
import { practiceForScope } from "../lib/makeup-tutorial-depth.ts";
import { techniqueVideosFor } from "../lib/technique-videos.ts";
import { createTutorialSearchPlans } from "../lib/tutorial-plan.ts";
import { rankTutorialVideos } from "../lib/video-relevance.ts";
const metrics = { faceRatio: 1.2, lowerFace: .36, eyeSpacing: .21, eyeSpan: .2, eyeGapToEyeWidth: 1.02, noseWidth: .2, mouthWidth: .36, lipFullness: .1, jawRatio: .75 };
const style = id => MAKEUP_STYLES.find(item => item.id === id);
test("全目录都有工具、顺序、边界、自查；各款步骤使用同一四区原配方和本人布局", () => {
  for (const item of MAKEUP_STYLES) {
    const advice = createBeautyAdvice(metrics, item, "starter", "diamond", "lean", true, { eyelid: "limited" });
    const plan = createPersonalizedMakeup(item, metrics, "diamond", "lean", { eyelid: "limited" });
    for (const topic of advice.topics) for (const step of topic.practice) for (const key of ["title", "tools", "action", "boundary", "check"]) assert.ok(step[key].length > 3, `${item.id}/${key}`);
    const makeup = JSON.stringify(advice.topics[0].practice);
    for (const region of plan.regions) assert.ok(makeup.includes(region.target), `${item.id}/${region.id}`);
    assert.ok(makeup.includes(plan.regions[0].placement));
    assert.ok(makeup.includes(plan.regions[2].placement));
    assert.ok(JSON.stringify(advice.topics[1].practice).includes(plan.hairFit.notes.join("；")));
  }
});
test("眼、唇局部文字范围不把其他区域步骤混入", () => {
  const steps = createBeautyAdvice(metrics, style("copper-navy-halves")).topics[0].practice;
  assert.equal(practiceForScope(steps, "eyes").length, 3);
  assert.ok(practiceForScope(steps, "eyes").every(step => step.region === "eyes"));
  assert.equal(practiceForScope(steps, "lips").length, 1);
  assert.ok(practiceForScope(steps, "lips").every(step => step.region === "lips"));
  assert.equal(practiceForScope(steps, "whole").length, 8);
});
test("新款内外双区不会变上下分色，露出较少按本人空间缩放但不删主色", () => {
  const plan = createPersonalizedMakeup(style("copper-navy-halves"), metrics, "long", "lean", { eyelid: "limited" });
  assert.match(plan.regions[0].placement, /内半段.*铜.*外半段.*藏蓝/);
  assert.match(plan.regions[0].placement, /同时缩小.*两色仍可辨/);
  const scores = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, [style("copper-navy-halves")], "long", "lean", { eyelid: "limited" })[0];
  assert.equal(Math.round(scores.contributions.reduce((sum, item) => sum + item.value, 0) * 100), Math.round(scores.ruleScore * 100));
  assert.match(createBeautyAdvice(metrics, style("copper-navy-halves")).topics[0].practice[2].boundary, /不是上铜下蓝/);
});
test("金属线、睫毛、点线与双调唇各有真实操作区别，不全套一段晕染", () => {
  const get = id => JSON.stringify(createBeautyAdvice(metrics, style(id)).topics[0].practice);
  assert.match(get("burgundy-metallic-wing"), /沿同一窄线补局部金属色/);
  assert.match(get("cobalt-upper-mascara"), /只给上睫着色/);
  assert.match(get("terracotta-dots"), /逐点轻触成小圆点/);
  assert.match(get("berry-core-ombre"), /外侧色.*唇心色/);
  assert.notEqual(get("burgundy-metallic-wing"), get("copper-navy-halves"));
});
test("质量受限文字不强套单一轮廓；三种本人面颊和七类布局可调而不改配方", () => {
  for (const shape of ["round", "square", "oval", "long", "heart", "diamond", "pear"]) for (const fullness of ["full", "balanced", "lean"]) {
    const advice = createBeautyAdvice(metrics, style("copper-navy-halves"), "starter", shape, fullness, true);
    assert.ok(JSON.stringify(advice.topics[0].practice).includes(style("copper-navy-halves").visualTargets[0]));
    assert.match(JSON.stringify(advice.topics[1].practice), /不修改五官/);
  }
  const limited = createBeautyAdvice(metrics, style("copper-navy-halves"), "starter", null, "unspecified", false, { geometryReliable: false, contourReliable: false });
  assert.match(JSON.stringify(limited.topics[0].practice), /本次比例证据受限/);
  assert.doesNotMatch(JSON.stringify(limited.topics[0].practice), /1\.02 倍/);
});
test("真实来源只在对应眼技法/发型技法展示，不用手法示例填整妆、轮廓或唇妆", () => {
  assert.equal(techniqueVideosFor("burgundy-metallic-wing", "eyes")[0].author, "Mallory Osses");
  assert.match(techniqueVideosFor("burgundy-metallic-wing", "eyes")[0].evidence, /字幕.*未观看/);
  assert.equal(techniqueVideosFor("copper-navy-halves", "eyes")[0].author, "Zabrena");
  assert.match(techniqueVideosFor("copper-navy-halves", "eyes")[0].mismatch, /不是铜内藏蓝外/);
  assert.equal(techniqueVideosFor("copper-navy-halves", "hair-technique", "defined-coils")[0].author, "Being Melody");
  assert.equal(techniqueVideosFor("burgundy-metallic-wing", "hair-technique", "low-chignon")[0].author, "Alex Gaboury");
  for (const id of ["burgundy-metallic-wing", "copper-navy-halves"]) for (const scope of ["whole", "lips", "layout", "hair-shape"]) assert.deepEqual(techniqueVideosFor(id, scope, "low-chignon"), []);
  assert.equal(techniqueVideosFor("olive-fine-wing", "hair-technique", "air-bob")[0].author, "Imogen Lamport");
});
test("两款精确视频召回拒绝同色异技法和内外上下混淆，不借标题中的另一部位凑数", () => {
  const fixtures = [
    ["burgundy-metallic-wing", "Burgundy metallic eyeliner tutorial", "Burgundy eyeshadow tutorial"],
    ["copper-navy-halves", "Copper inner navy outer upper lid inner outer eyeshadow tutorial", "Copper upper navy lower two tone eyeshadow tutorial"],
  ];
  for (const [id, good, bad] of fixtures) {
    const scope = createTutorialSearchPlans(style(id))[0].scopes[1];
    const results = rankTutorialVideos([good, bad].map((title, i) => ({ title, author: "synthetic-not-content-validation", url: `https://example.test/${i}` })), scope.query, scope);
    assert.deepEqual(results.map(video => video.title), [good]);
  }
});
test("最新教程妆发筛选准确且不替换旧款", () => {
  const filtered = filterMakeupCatalog(MAKEUP_STYLES, "", "all", "tutorial", "recommended");
  assert.deepEqual(filtered.map(item => item.id).sort(), ["burgundy-metallic-wing", "copper-navy-halves"]);
  assert.equal(MAKEUP_STYLES.filter(item => item.collection === "precision").length, 2);
});
