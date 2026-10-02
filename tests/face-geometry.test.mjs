import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { extractFaceMetrics, eyeSpacingEvidence, featurePlacementNotes } = await import("../lib/face-geometry.ts");
const { suggestFaceShape, resolveFaceShape, automaticOutlineEvidence } = await import("../lib/face-shape-fit.ts");
const { MAKEUP_STYLES, rankMakeupStyles, DEFAULT_PREFERENCES } = await import("../lib/makeup-catalog.ts");
const { createPersonalizedMakeup } = await import("../lib/personalized-makeup.ts");
const { createFacePlacementNotes } = await import("../lib/chatgpt-makeup-plan.ts");
const base = { faceRatio: 1.2, lowerFace: .38, eyeSpacing: .25, eyeSpan: .25, noseWidth: .2, mouthWidth: .38, lipFullness: .1, jawRatio: .76, templeRatio: .85 };
function landmarks() {
  const points = Array.from({ length: 478 }, () => ({ x: .5, y: .5, z: 0 }));
  const left = [10,109,67,103,54,21,162,127,234,93,132,58,172,136,150,149,176,148,152];
  const right = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152];
  for (let j = 0; j < left.length; j++) {
    const t = j / (left.length - 1), spread = .3 * Math.sin(Math.PI * t);
    points[left[j]] = { x: .5 - spread, y: .1 + .8 * t, z: 0 };
    points[right[j]] = { x: .5 + spread, y: .1 + .8 * t, z: 0 };
  }
  for (const [i,x,y] of [[33,.28,.42],[133,.43,.42],[362,.57,.42],[263,.72,.42],[2,.5,.6],[98,.46,.6],[327,.54,.6],[61,.4,.7],[291,.6,.7],[0,.5,.67],[17,.5,.73],[13,.5,.69],[14,.5,.71]]) points[i] = { x, y, z: 0 };
  return points;
}

test("本人测量在同图缩放、镜像和轻微旋转下保持一致；下部轮廓按同高度截面", () => {
  const points = landmarks(), expected = extractFaceMetrics(points, 1000, 1200);
  assert.ok(expected.chinWidthRatio > .2 && expected.chinWidthRatio < .5);
  assert.equal(expected.midfaceSpaceRatio, .125);
  assert.equal(expected.lowerLipSurfaceRatio, .12);
  const scaled = extractFaceMetrics(points, 2000, 2400);
  const mirrored = extractFaceMetrics(points.map(p => ({ ...p, x: 1 - p.x })), 1000, 1200);
  const angle = .13, rotated = points.map(p => { const x = (p.x - .5) * 1000, y = (p.y - .5) * 1200; return { ...p, x: .5 + (x * Math.cos(angle) - y * Math.sin(angle)) / 1000, y: .5 + (x * Math.sin(angle) + y * Math.cos(angle)) / 1200 }; });
  for (const actual of [scaled, mirrored, extractFaceMetrics(rotated, 1000, 1200)]) for (const key of Object.keys(expected)) assert.ok(Math.abs(actual[key] - expected[key]) <= .0001, key);
});

test("不完整关键点、无效原图和重叠定位拒绝测量，不制造中性脸型", () => {
  assert.throws(() => extractFaceMetrics([], 100, 100));
  assert.throws(() => extractFaceMetrics(landmarks(), NaN, 100));
  assert.throws(() => extractFaceMetrics(Array.from({length: 478}, () => ({ x: .5, y: .5 })), 100, 100));
  assert.equal(eyeSpacingEvidence({ ...base, eyeGapToEyeWidth: NaN }).direction, "unknown");
  assert.equal(eyeSpacingEvidence({ ...base, eyeSpacing: NaN, eyeGapToEyeWidth: undefined }).direction, "unknown");
});

test("同图两次检测即使数值差较小，跨越轮廓分类仍显示相邻而非稳定结果", () => {
  const metrics = { ...base, jawRatio: .82, templeRatio: .9, outlineCrossCheck: { faceRatio: 1.2, jawRatio: .76, templeRatio: .85 } };
  const suggestion = suggestFaceShape(metrics);
  assert.equal(suggestion.primary, "square"); assert.equal(suggestion.viewConflict, true);
  assert.ok(suggestion.nearby.includes("oval")); assert.equal(suggestion.boundary, true);
  assert.equal(resolveFaceShape(metrics), null); assert.equal(resolveFaceShape(metrics, "round"), "round");
  assert.match(suggestion.note, /数值差异较小/);
  assert.ok(automaticOutlineEvidence(metrics).basis.some(line => line.includes("两次")));
  assert.equal(automaticOutlineEvidence(metrics).stable, false);
  const stable = { ...base, faceRatio: 1.4, outlineCrossCheck: {faceRatio:1.41,jawRatio:.76,templeRatio:.85} };
  assert.equal(resolveFaceShape(stable), "long");
});

test("眼间距优先按本人眼宽，中间区不因宽脸窄脸自动制造眼头或眼尾重点", () => {
  for (const [ratio, direction] of [[.7,"narrow"],[.8,"balanced"],[1,"balanced"],[1.2,"balanced"],[1.3,"wide"]]) assert.equal(eyeSpacingEvidence({ ...base, eyeGapToEyeWidth: ratio }).direction, direction);
  const a = rankMakeupStyles({ ...base, eyeSpacing:.3,eyeGapToEyeWidth:1 }, DEFAULT_PREFERENCES);
  const b = rankMakeupStyles({ ...base, eyeSpacing:.18,eyeGapToEyeWidth:1 }, DEFAULT_PREFERENCES);
  assert.deepEqual(a.map(s=>[s.id,s.ruleScore]), b.map(s=>[s.id,s.ruleScore]));
  const narrow = rankMakeupStyles({ ...base, eyeGapToEyeWidth:.7 }, DEFAULT_PREFERENCES);
  const wide = rankMakeupStyles({ ...base, eyeGapToEyeWidth:1.4 }, DEFAULT_PREFERENCES);
  assert.notDeepEqual(narrow.slice(0,3).map(s=>s.id), wide.slice(0,3).map(s=>s.id));
  assert.equal(eyeSpacingEvidence(base, false).direction, "unknown");
});

test("全部100款本人区域、推荐与出图说明同源，张口不当作静态唇形或扩唇授权", () => {
  const metrics = { ...base,eyeGapToEyeWidth:1.3,mouthOpenRatio:.2 };
  const notes = featurePlacementNotes(metrics);
  for (const style of MAKEUP_STYLES) {
    const plan = createPersonalizedMakeup(style, metrics, null, "unspecified", {contourReliable:false});
    assert.ok(plan.regions[0].placement.includes(notes[0]),style.id);
    assert.ok(plan.regions[3].placement.includes(notes[1]),style.id);
    assert.ok(plan.steps.includes(notes[1]),style.id);
    assert.deepEqual(plan.regions.map(r=>r.target),createPersonalizedMakeup(style, base).regions.map(r=>r.target));
  }
  assert.ok(createFacePlacementNotes(metrics).some(note=>note.includes("张口／微笑")));
  assert.deepEqual(featurePlacementNotes(metrics,false),[]);
  const blocked=createPersonalizedMakeup(MAKEUP_STYLES[0],metrics,null,"unspecified",{geometryReliable:false});
  assert.ok(!blocked.regions[0].placement.includes("本人平均眼宽"));
  assert.ok(!blocked.regions[3].placement.includes("张口／微笑"));
});

test("张口时暂停静态嘴宽唇妆加分，不拒绝整张照片或禁止本人选唇妆", async () => {
  const { additionalMatchEvidence } = await import("../lib/makeup-match.ts");
  const style = MAKEUP_STYLES.find(s=>s.id === "cocoa-cherry-gloss");
  assert.ok(style);
  // Isolate static mouth-WIDTH contribution from the separate two-band
  // execution warning (a narrow closed surface now has its own weight).
  const closed=additionalMatchEvidence(style,{...base,lipFullness:.28,mouthOpenRatio:.01},{});
  const opened=additionalMatchEvidence(style,{...base,lipFullness:.28,mouthOpenRatio:.2},{});
  assert.equal(closed.score-opened.score,.5);
  assert.ok(opened.cautions.some(note=>note.includes("不把此时嘴宽")));
  assert.ok(!opened.cautions.some(note=>note.includes("不能分析")));
});
