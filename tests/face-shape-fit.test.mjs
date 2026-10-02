import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { FACE_SHAPE_PROFILES, suggestFaceShape, resolveFaceShape, faceShapePlacementNotes } = await import("../lib/face-shape-fit.ts");
const { MAKEUP_STYLES, DEFAULT_PREFERENCES, rankMakeupStyles } = await import("../lib/makeup-catalog.ts");
const { createBeautyAdvice } = await import("../lib/beauty-advice.ts");
const { createChatGPTMakeupPlan, createFacePlacementNotes, createMakeupCorrectionPrompt } = await import("../lib/chatgpt-makeup-plan.ts");
const base = { faceRatio: 1.2, lowerFace: .38, eyeSpacing: .22, eyeSpan: .2, noseWidth: .2, mouthWidth: .38, lipFullness: .1, jawRatio: .766, templeRatio: .851 };
const fixtures = { round: { faceRatio: 1.1 }, square: { jawRatio: .82 }, oval: {}, long: { faceRatio: 1.35 }, heart: { templeRatio: .94, jawRatio: .66 }, diamond: { templeRatio: .84, jawRatio: .66 }, pear: { templeRatio: .82, jawRatio: .84 } };

test("七类轮廓有不同布局、真实独立图片和明确的对应妆容", async () => {
  assert.equal(FACE_SHAPE_PROFILES.length, 7);
  assert.equal(new Set(FACE_SHAPE_PROFILES.map((p) => p.blush)).size, 7);
  const hashes = new Set();
  for (const profile of FACE_SHAPE_PROFILES) {
    assert.ok(MAKEUP_STYLES.some((style) => style.id === profile.styleId));
    const bytes = await readFile(new URL("../public" + profile.image, import.meta.url));
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.format, "webp");
    assert.equal(metadata.width, 1024);
    assert.equal(metadata.height, 1536);
    hashes.add(createHash("sha256").update(bytes).digest("hex"));
    const source = await sharp(await readFile(new URL(`../assets/face-shape-generation/originals/${profile.id}.png`, import.meta.url))).metadata();
    assert.equal(source.format, "png");
  }
  assert.equal(hashes.size, 7);
});

test("可测比例提供七种试用候选，不把候选当已校准分类", () => {
  for (const [id, changes] of Object.entries(fixtures)) {
    const suggestion = suggestFaceShape({ ...base, ...changes });
    assert.equal(suggestion.primary, id);
    assert.equal(suggestion.alternatives.length, 2);
    assert.match(suggestion.note, /未做脸型分类准确率校准/);
    assert.match(suggestion.note, /颞侧宽不等于真实额头/);
  }
});

test("缺少测量不伪造脸型，手动选择优先于粗测，边界保留相邻候选", () => {
  assert.equal(suggestFaceShape({ ...base, faceRatio: NaN }).primary, null);
  assert.equal(suggestFaceShape({ ...base, jawRatio: Infinity }).primary, null);
  assert.equal(resolveFaceShape({ ...base, faceRatio: 1.1 }, "square"), "square");
  assert.equal(suggestFaceShape({ ...base, faceRatio: 1.159 }).primary, "round");
  assert.ok(suggestFaceShape({ ...base, faceRatio: 1.159 }).alternatives.includes("oval"));
  assert.ok(suggestFaceShape({ ...base, faceRatio: 1.16 }).alternatives.length);
});

test("规则分界附近保留候选但不采用自动模板，手动选择仍优先；邻域不是置信度", () => {
  const boundaries = [
    { faceRatio: 1.159 }, { faceRatio: 1.27 }, { jawRatio: .79, templeRatio: .9 },
    { templeRatio: .83, jawRatio: .84 }, { templeRatio: .845, jawRatio: .66 },
    { templeRatio: .87, jawRatio: .77 },
  ];
  for (const change of boundaries) {
    const metrics = { ...base, ...change };
    const suggestion = suggestFaceShape(metrics);
    assert.equal(suggestion.boundary, true, JSON.stringify(change));
    assert.ok(suggestion.primary && suggestion.nearby.length);
    assert.ok(!suggestion.nearby.includes(suggestion.primary));
    assert.match(suggestion.note, /暂停自动轮廓加分/);
    assert.match(suggestion.note, /不是误差估计或置信度/);
    assert.equal(resolveFaceShape(metrics), null);
    for (const profile of FACE_SHAPE_PROFILES) assert.equal(resolveFaceShape(metrics, profile.id), profile.id);
  }
});

test("远离分界仍可提供七类规则候选，不因无关阈值或缺少颞侧测量误停所有自动建议", () => {
  const clear = {
    round: { faceRatio: 1.1, jawRatio: .7, templeRatio: .9 },
    square: { faceRatio: 1.2, jawRatio: .86, templeRatio: .9 },
    oval: { faceRatio: 1.2, jawRatio: .778, templeRatio: .857 },
    long: { faceRatio: 1.4, jawRatio: .79, templeRatio: .83 },
    heart: { faceRatio: 1.2, jawRatio: .66, templeRatio: .94 },
    diamond: { faceRatio: 1.2, jawRatio: .66, templeRatio: .8 },
    pear: { faceRatio: 1.2, jawRatio: .86, templeRatio: .8 },
  };
  for (const [id, change] of Object.entries(clear)) {
    const metrics = { ...base, ...change };
    assert.equal(suggestFaceShape(metrics).boundary, false, id);
    assert.equal(resolveFaceShape(metrics), id);
  }
  assert.equal(resolveFaceShape({ ...base, faceRatio: 1.4, templeRatio: undefined }), "long");
  assert.equal(resolveFaceShape({ ...base, faceRatio: NaN }), null);
});

test("同样照片和偏好下，轮廓布局改变排序与理由，但不禁用目录中的其他款", () => {
  const rankings = FACE_SHAPE_PROFILES.map((profile) => rankMakeupStyles(base, DEFAULT_PREFERENCES, MAKEUP_STYLES, profile.id));
  assert.ok(new Set(rankings.map((styles) => styles.slice(0, 3).map((style) => style.id).join(","))).size >= 4);
  for (const [index, styles] of rankings.entries()) {
    assert.equal(styles.length, MAKEUP_STYLES.length);
    assert.ok(styles.every((style) => style.reasons[0].includes(FACE_SHAPE_PROFILES[index].label)));
    assert.ok(styles.every((style) => !style.reasons.join("").includes("适配度百分比")));
  }
  const longManual = rankMakeupStyles(base, DEFAULT_PREFERENCES, MAKEUP_STYLES, "long");
  const squareManual = rankMakeupStyles(base, DEFAULT_PREFERENCES, MAKEUP_STYLES, "square");
  assert.notDeepEqual(longManual.slice(0, 3).map((s) => s.id), squareManual.slice(0, 3).map((s) => s.id));
  assert.ok(longManual.some((style) => style.reasons.some((reason) => reason.includes("横向展开的腮红"))));
  assert.ok(squareManual.some((style) => style.reasons.some((reason) => reason.includes("低对比脸周过渡"))));
});

test("本人出图使用所选轮廓位置规则，但妆色、五官与身份不按模特替换", () => {
  for (const profile of FACE_SHAPE_PROFILES) {
    const style = MAKEUP_STYLES.find((style) => style.id === profile.styleId);
    const plan = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: true, hairDirection: "自然层次", faceShape: profile.id, placementSteps: createFacePlacementNotes(base, profile.id) });
    assert.ok(plan.prompt.includes(profile.blush));
    assert.ok(plan.prompt.includes(profile.contour));
    assert.match(plan.prompt, /模特与本人轮廓不同也不能复制模特的脸/);
    assert.match(plan.prompt, /所选妆容的色相、眼影层次和唇部质地保持/);
    assert.match(plan.prompt, /不移动五官或重塑脸型/);
    assert.ok(createMakeupCorrectionPrompt(plan, "other", "腮红边缘太硬").includes(profile.label));
    assert.ok(faceShapePlacementNotes(base, profile.id).some((line) => line.includes(profile.blush)));
  }
});

test("脸型参考、图2文件和妆容名称对应，教程词含布局主题但不包含照片", () => {
  for (const profile of FACE_SHAPE_PROFILES) {
    const style = MAKEUP_STYLES.find((style) => style.id === profile.styleId);
    const plan = createChatGPTMakeupPlan({ style: { ...style, image: profile.image, hairPreset: profile.hairPreset }, preferences: DEFAULT_PREFERENCES, includeHair: true, hairReference: true, hairDirection: "层次", faceShape: profile.id, reference: { fileName: `${profile.id}.webp`, label: `${profile.label}轮廓 · ${style.name}原创妆发参考` } });
    assert.equal(plan.title, style.name);
    assert.equal(plan.reference.fileName, `${profile.id}.webp`);
    assert.ok(plan.prompt.includes(`${profile.label}轮廓 · ${style.name}`));
    const advice = createBeautyAdvice(base, style, "advanced", profile.id);
    assert.ok(advice.topics[0].steps.includes(profile.blush));
    assert.ok(advice.topics.slice(1).every((topic) => topic.tutorialSearch.scopes[0].faceShape === profile.id));
    assert.ok(!advice.topics[0].searchQuery.includes("腮红位置"), "整妆与轮廓摆放分开检索，避免长关键词混题");
    assert.ok(!advice.topics.some((topic) => topic.searchQuery.includes("blob:")));
  }
});

test("手动不修容优先于轮廓模板，不擅自追加下颌阴影", () => {
  const style = MAKEUP_STYLES.find((style) => style.id === "milk-tea-rose");
  const plan = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: false, hairDirection: "", faceShape: "square", contourPresetId: "none", contourIsManual: true, placementSteps: createFacePlacementNotes(base) });
  assert.match(plan.prompt, /我已手动选择脸周修饰/);
  assert.match(plan.prompt, /不额外画鼻影或下颌阴影/);
  assert.match(plan.prompt, /不额外加入轮廓模板的修容/);
  assert.doesNotMatch(plan.prompt, /下颌角外侧少量低对比妆影/);
  assert.match(createMakeupCorrectionPrompt(plan, "other", "腮红边界太硬"), /以手动脸周方案为准/);
});
