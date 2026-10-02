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
const { FACE_FULLNESS_PROFILES, faceFullnessProfile, combineFaceFit } = await import("../lib/face-fullness-fit.ts");
const { FACE_SHAPE_PROFILES, suggestFaceShape } = await import("../lib/face-shape-fit.ts");
const { MAKEUP_STYLES, DEFAULT_PREFERENCES, rankMakeupStyles, gptStyleCandidates } = await import("../lib/makeup-catalog.ts");
const { createBeautyAdvice } = await import("../lib/beauty-advice.ts");
const { createChatGPTMakeupPlan, createMakeupCorrectionPrompt } = await import("../lib/chatgpt-makeup-plan.ts");
const { personalHairFit } = await import("../lib/hair-placement-fit.ts");
const metrics = { faceRatio: 1.2, lowerFace: .38, eyeSpacing: .22, eyeSpan: .2, noseWidth: .2, mouthWidth: .38, lipFullness: .1, jawRatio: .766, templeRatio: .851 };
const style = MAKEUP_STYLES.find((item) => item.id === "lilac-liner");

test("默认不推测胖瘦，未指定状态保留旧布局，骨相候选不生成体重结论", () => {
  assert.equal(faceFullnessProfile(), null);
  assert.equal(combineFaceFit(null), null);
  assert.equal(combineFaceFit("round").blush, FACE_SHAPE_PROFILES[0].blush);
  assert.equal(combineFaceFit("round").volume, null);
  assert.equal(suggestFaceShape(metrics).primary, "oval");
});

test("七种轮廓可与三种面颊状态组成21个不同布局，不把圆形绑定为饱满", () => {
  const signatures = new Set();
  for (const shape of FACE_SHAPE_PROFILES) {
    for (const volume of FACE_FULLNESS_PROFILES) {
      const fit = combineFaceFit(shape.id, volume.id);
      assert.equal(fit.shape.id, shape.id);
      assert.equal(fit.volume.id, volume.id);
      assert.ok(fit.blush.startsWith(shape.blush));
      assert.match(fit.boundary, /不判断体重、BMI或健康/);
      signatures.add([fit.blush, fit.contour, fit.hair].join("|"));
      if (volume.id === "lean") {
        assert.equal(fit.contourPreset, "none");
        assert.match(fit.contour, /不再叠深修容/);
        assert.ok(!fit.contour.includes("下颌角外侧少量低对比妆影"));
      }
    }
  }
  assert.equal(signatures.size, 21);
  const longFull = combineFaceFit("long", "full");
  assert.match(longFull.blush, /横向展开/);
  assert.match(longFull.hair, /颅顶不堆高/);
  assert.equal(longFull.hairPreset, "side-volume");
});

test("手动面颊状态参与规则分数与原因，仍提供40款自由选择和自选优先", () => {
  const full = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, "round", "full");
  const lean = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, "round", "lean");
  assert.equal(full.length, MAKEUP_STYLES.length);
  assert.equal(lean.length, MAKEUP_STYLES.length);
  assert.ok(full.some((item) => item.ruleScore !== lean.find((other) => other.id === item.id).ruleScore));
  assert.ok(full.every((item) => item.reasons.some((reason) => reason.includes("偏饱满是你的手动选择"))));
  assert.ok(lean.every((item) => item.reasons.some((reason) => reason.includes("偏清瘦是你的手动选择"))));
  assert.equal(gptStyleCandidates(metrics, DEFAULT_PREFERENCES, "lilac-liner", "round", "full")[0].id, "lilac-liner");
});

test("21种组合写入实际出图目标，保留紫色妆容和本人面颊体积而非生成胖瘦变化", () => {
  for (const shape of FACE_SHAPE_PROFILES) for (const volume of FACE_FULLNESS_PROFILES) {
    const fit = combineFaceFit(shape.id, volume.id);
    const plan = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: true, hairDirection: "柔波纹", hairPresetId: fit.hairPreset, hairIsFaceFit: true, faceShape: shape.id, fullness: volume.id, contourPresetId: fit.contourPreset });
    assert.ok(plan.prompt.includes(fit.blush));
    assert.ok(plan.prompt.includes(fit.contour));
    for (const note of personalHairFit({ hairPreset: fit.hairPreset }, shape.id, volume.id).notes) assert.ok(plan.prompt.includes(note));
    assert.match(plan.prompt, /紫灰眼影与深紫细眼线/);
    assert.match(plan.prompt, /保留本人原有面颊体积，不瘦脸、填脸或改变骨相/);
    assert.match(plan.prompt, /由我手动选择/);
    assert.match(plan.prompt, /不得复制图2的脸型、五官、肤色/);
  }
});

test("手动修饰和发型优先；只换妆不越界改变头发", () => {
  const plan = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: true, hairDirection: "低马尾", hairPresetId: "low-pony", hairIsFaceFit: false, faceShape: "square", fullness: "lean", contourPresetId: "none", contourIsManual: true });
  assert.match(plan.prompt, /不额外画鼻影或下颌阴影/);
  assert.match(plan.prompt, /不额外叠加饱满度模板/);
  assert.doesNotMatch(plan.prompt, /轮廓与面颊状态的结构目标/);
  const makeupOnly = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: false, hairDirection: "", hairIsFaceFit: true, faceShape: "long", fullness: "full" });
  assert.equal(makeupOnly.hairWorkflow, "none");
  assert.match(makeupOnly.prompt, /本轮只改变妆面，不改变发型/);
  assert.doesNotMatch(makeupOnly.prompt, /轮廓与面颊状态的结构目标/);
});

test("纠偏和分步第二轮保持原面颊体积，未评价与符合预期不生成纠偏", () => {
  const plan = createChatGPTMakeupPlan({ style, preferences: DEFAULT_PREFERENCES, includeHair: true, hairDirection: "层次", hairWorkflow: "staged", faceShape: "heart", fullness: "full" });
  assert.match(plan.hairPrompt, /保留本人原有面颊体积/);
  assert.match(createMakeupCorrectionPrompt(plan, "other", "腮红太靠近鼻翼"), /保持我手动选择的面部状态“偏饱满”/);
  assert.equal(createMakeupCorrectionPrompt(plan, "expected"), "");
  assert.equal(createMakeupCorrectionPrompt(plan, null), "");
});

test("教程建议携带实际轮廓与手动面颊状态，不包含体重诊断或照片数据", () => {
  for (const volume of FACE_FULLNESS_PROFILES) {
    const fit = combineFaceFit("diamond", volume.id);
    const advice = createBeautyAdvice(metrics, style, "advanced", "diamond", volume.id);
    assert.ok(advice.topics[0].steps.includes(fit.blush));
    for (const note of personalHairFit(style, "diamond", volume.id).notes) assert.ok(advice.topics[1].steps.includes(note));
    assert.ok(advice.topics[2].steps.includes(fit.contour));
    assert.ok(advice.topics.slice(1).every((topic) => topic.tutorialSearch.scopes[0].faceShape === "diamond"));
    if (volume.id !== "balanced") assert.ok(advice.topics[2].searchQuery.includes(volume.id === "full" ? "饱满面颊" : "清瘦面颊"));
    assert.ok(!advice.topics[0].searchQuery.includes("面颊"), "妆容颜色与面颊布局分开检索");
    assert.ok(advice.topics.every((topic) => topic.internationalQuery.includes(volume.internationalTerm)));
    assert.ok(!advice.topics.some((topic) => /BMI|blob:|data:image|体重/.test(topic.searchQuery)));
  }
});

test("三张独立照片均绑定奶茶豆沙配方，PNG源图和真实WebP存在", async () => {
  const hashes = new Set();
  const manifest = JSON.parse(await readFile(new URL("../assets/face-fullness-generation/prompts-and-files.json", import.meta.url), "utf8"));
  for (const volume of FACE_FULLNESS_PROFILES) {
    assert.equal(volume.styleId, "milk-tea-rose");
    const bytes = await readFile(new URL("../public" + volume.image, import.meta.url));
    const meta = await sharp(bytes).metadata();
    assert.equal(meta.format, "webp");
    assert.equal(meta.width, 1024);
    assert.equal(meta.height, 1536);
    hashes.add(createHash("sha256").update(bytes).digest("hex"));
    const png = await sharp(await readFile(new URL(`../assets/face-fullness-generation/originals/${volume.id}.png`, import.meta.url))).metadata();
    assert.equal(png.format, "png");
    const request = manifest.styles.find((item) => item.id === volume.id);
    assert.equal(request.styleId, volume.styleId);
    assert.match(request.prompt, /MILK TEA ROSE/);
    assert.match(request.prompt, /gray-beige taupe/);
    assert.match(request.prompt, /not a real person or celebrity/);
  }
  assert.equal(hashes.size, 3);
});
