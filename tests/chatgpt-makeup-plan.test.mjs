import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { DEFAULT_PREFERENCES, MAKEUP_STYLES } from "../lib/makeup-catalog.ts";
// Match the app bundler's extensionless local TS imports in native Node tests.
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan, createFacePlacementNotes, createMakeupCorrectionPrompt, getMakeupVisualTargets, HAIR_DIRECTIONS, MAKEUP_CORRECTION_ISSUES } = await import("../lib/chatgpt-makeup-plan.ts");
const { HAIR_PRESETS, CONTOUR_PRESETS, recommendedContour } = await import("../lib/look-details.ts");

const base = { style: MAKEUP_STYLES[0], preferences: DEFAULT_PREFERENCES, includeHair: false, hairDirection: HAIR_DIRECTIONS["natural-layers"] };
const bronze = MAKEUP_STYLES.find((style) => style.id === "bronze-terra");
const metrics = { faceRatio: 1.2, lowerFace: .38, eyeSpacing: .22, eyeSpan: .2, noseWidth: .2, mouthWidth: .38, lipFullness: .1, jawRatio: .735 };

test("四十种妆容产生不同的四区域目标，不再拼接易冲突的教程步骤", () => {
  const plans = MAKEUP_STYLES.map((style) => createChatGPTMakeupPlan({ ...base, style }));
  assert.equal(new Set(plans.map((plan) => plan.prompt)).size, MAKEUP_STYLES.length);
  assert.equal(new Set(plans.map((plan) => plan.visualTargets[0].target)).size, MAKEUP_STYLES.filter(style => !style.referenceBaseId).length);
  for (let i = 0; i < plans.length; i++) {
    assert.equal(plans[i].version, "3");
    assert.equal(plans[i].title, MAKEUP_STYLES[i].name);
    assert.deepEqual(plans[i].visualTargets.map((target) => target.region), ["眼妆", "眉妆", "腮红与修饰", "唇妆"]);
    for (const target of plans[i].visualTargets) assert.ok(plans[i].prompt.includes(target.target));
    if (MAKEUP_STYLES[i].image) assert.equal(plans[i].reference.fileName, MAKEUP_STYLES[i].image.split("/").pop());
    else { assert.equal(plans[i].reference, null); assert.match(plans[i].prompt, /这次没有图2/); }
  }
});

test("双图分工：本人是唯一身份与编辑目标，参考不迁移肤色、脸型或摄影光", () => {
  const plan = createChatGPTMakeupPlan(base);
  assert.match(plan.prompt, /图1＝本人原照片，唯一编辑目标/);
  assert.match(plan.prompt, /图2＝.+妆容参考/);
  assert.match(plan.prompt, /不得复制图2的脸型、五官、肤色、衣服、背景或摄影光/);
  assert.match(plan.prompt, /不要瘦脸、放大眼睛、换脸或改变年龄/);
  assert.match(plan.prompt, /不要用其他模特的脸替代/);
  assert.match(plan.prompt, /不要改白平衡、曝光或背景/);
  assert.match(plan.prompt, /不是已经验证的‘最适合’结论/);
  assert.doesNotMatch(plan.prompt, /相似度\d|适配度\d|最适合100/);
});

test("日晒铜棕明确要求铜金眼妆、陶土腮红和替换肉桂棕唇，不靠整脸晒黑", () => {
  const plan = createChatGPTMakeupPlan({ ...base, style: bronze, photoMakeupState: "made-up" });
  assert.match(plan.prompt, /铜金珠光/);
  assert.match(plan.prompt, /陶土橘棕/);
  assert.match(plan.prompt, /肉桂棕到焦糖棕/);
  assert.match(plan.prompt, /替换原橘粉唇色/);
  assert.match(plan.prompt, /不把整张脸或身体晒黑/);
  assert.ok(!plan.prompt.includes(bronze.steps.at(-1)));
});

test("参考妆感模式不被日常和轻透选项无意淡化", () => {
  const plan = createChatGPTMakeupPlan({ ...base, style: bronze, preferences: { ...DEFAULT_PREFERENCES, occasion: "daily", intensity: "light" } });
  assert.equal(plan.transferMode, "reference");
  assert.match(plan.prompt, /不要因‘日常’自动将参考妆面淡化为裸妆/);
  assert.match(plan.prompt, /以图2妆面的色相/);
  assert.doesNotMatch(plan.prompt, /按我的偏好适配/);
});

test("选择偏好适配模式才应用场合、浓淡与色调", () => {
  const plan = createChatGPTMakeupPlan({ ...base, transferMode: "adapted", preferences: { occasion: "evening", intensity: "bold", palette: "cool", level: "advanced" } });
  assert.match(plan.prompt, /场合晚间/);
  assert.match(plan.prompt, /鲜明而有层次/);
  assert.match(plan.prompt, /偏冷色调/);
  assert.match(plan.prompt, /可比参考更淡/);
  assert.match(plan.prompt, /进阶细节不能通过改变五官结构实现/);
});

test("只换妆保留头发，分步模式独立提供第二轮指令，发型细节不混入第一轮", () => {
  assert.equal(createChatGPTMakeupPlan(base).hairPrompt, null);
  for (const hairDirection of Object.values(HAIR_DIRECTIONS)) {
    const plan = createChatGPTMakeupPlan({ ...base, includeHair: true, hairWorkflow: "staged", hairDirection });
    assert.equal(plan.hair, hairDirection);
    assert.match(plan.prompt, /本轮只改变妆面，不改变发型/);
    assert.ok(!plan.prompt.includes(hairDirection));
    assert.match(plan.hairPrompt, /图2是我已确认的本人妆后图，是本次编辑目标/);
    assert.ok(plan.hairPrompt.includes(hairDirection));
    assert.match(plan.hairPrompt, /不要重画已经确认的妆面/);
    assert.match(plan.hairPrompt, /只调整头发造型，不改变脸型/);
  }
});

test("关闭参考图时指令不会要求不存在的图2", () => {
  const plan = createChatGPTMakeupPlan({ ...base, reference: null });
  assert.equal(plan.reference, null);
  assert.match(plan.prompt, /这次没有图2/);
  assert.match(plan.prompt, /以以下区域目标/);
  assert.doesNotMatch(plan.prompt, /以图2妆面|图2＝/);
});

test("自选参考图按实际妆面迁移，不误用所选卡片的固定铜棕配色", () => {
  const plan = createChatGPTMakeupPlan({ ...base, style: bronze, reference: { fileName: "my-reference.png", label: "我的妆容参考", isCustom: true } });
  assert.match(plan.prompt, /my-reference\.png/);
  assert.match(plan.prompt, /以我上传的图2妆面为准/);
  assert.doesNotMatch(plan.prompt, /铜金珠光|陶土橘棕|肉桂棕到焦糖棕/);
  assert.match(plan.visualTargets[0].target, /图2实际眼影色相/);
});

test("已经化妆、素颜和不确定使用不同原妆处理指令，不伪造素颜图", () => {
  const madeUp = createChatGPTMakeupPlan({ ...base, photoMakeupState: "made-up" });
  const bare = createChatGPTMakeupPlan({ ...base, photoMakeupState: "bare" });
  assert.match(madeUp.prompt, /这是替换妆面/);
  assert.match(madeUp.prompt, /不生成假想素颜图/);
  assert.match(bare.prompt, /图1为素颜或淡妆/);
  assert.match(createChatGPTMakeupPlan(base).prompt, /图1可能已有妆容/);
});

test("自选名称与补充偏好优先于基础风格，但不能覆盖身份边界", () => {
  const plan = createChatGPTMakeupPlan({ ...base, customName: "  猫系豆沙妆  ", extraInstructions: "眼线细一点", placementSteps: ["沿实际眼尾调整边界"] });
  assert.equal(plan.title, "猫系豆沙妆");
  assert.match(plan.prompt, /我的自选妆容/);
  assert.match(plan.prompt, /眼线细一点/);
  assert.match(plan.prompt, /沿实际眼尾调整边界/);
  assert.match(plan.prompt, /保留本人身份的要求不变/);
});

test("重新输入同一名称不误标为覆盖原风格的自选妆", () => {
  const plan = createChatGPTMakeupPlan({ ...base, customName: ` ${base.style.name} ` });
  assert.doesNotMatch(plan.prompt, /自选优先/);
});

test("面部位置说明来自本次比例，不引入削弱风格的泛泛步骤", () => {
  const notes = createFacePlacementNotes(metrics);
  assert.match(notes[0], /1\.20/);
  assert.match(notes[0], /73\.5%/);
  assert.match(notes[1], /不要照搬参考人物的五官坐标/);
  assert.notEqual(notes[0], createFacePlacementNotes({ ...metrics, faceRatio: 1.4 })[0]);
});

test("六类纠偏各自只修正一个问题，三张图的分工明确", () => {
  const plan = createChatGPTMakeupPlan({ ...base, style: bronze, includeHair: true, hairReference: true });
  const prompts = MAKEUP_CORRECTION_ISSUES.map(({ id }) => createMakeupCorrectionPrompt(plan, id, "眼线太粗，只细化眼线边缘"));
  assert.equal(new Set(prompts).size, 6);
  for (const prompt of prompts) {
    assert.match(prompt, /本次只修正一个问题/);
    assert.match(prompt, /图1＝本人原照片；图2＝.+图3＝上一张不满意的结果/);
    assert.match(prompt, /人物身份、自然肤色、脸型/);
  }
  assert.match(prompts[0], /妆面变化过弱/);
  assert.match(prompts[1], /只纠正眼影、腮红和唇色/);
  assert.match(prompts[2], /头发没有按方案改变/);
  assert.match(prompts[3], /重新从图1编辑/);
  assert.match(prompts[4], /只恢复图1的背景/);
  assert.match(prompts[5], /眼线太粗，只细化眼线边缘/);
});

test("未评价和符合预期不产生纠偏指令，其他问题为空时不猜测原因", () => {
  const plan = createChatGPTMakeupPlan(base);
  assert.equal(createMakeupCorrectionPrompt(plan, null), "");
  assert.equal(createMakeupCorrectionPrompt(plan, "expected", "妆感太弱"), "");
  for (const description of [undefined, "", " \n\t "]) assert.equal(createMakeupCorrectionPrompt(plan, "other", description), "");
});

test("其他问题只修描述的内容，保留满意部分与已确认要求，不默认加浓妆感", () => {
  const plan = createChatGPTMakeupPlan({ ...base, style: bronze, includeHair: true, extraInstructions: "唇色更偏豆沙" });
  const prompt = createMakeupCorrectionPrompt(plan, "other", "  眼线太粗，希望细一点，保留原有唇色。  ");
  assert.match(prompt, /【我描述的这一个问题】眼线太粗，希望细一点，保留原有唇色。/);
  assert.match(prompt, /不默认认为妆感太弱，不自动加浓/);
  assert.doesNotMatch(prompt, /上一版妆面变化过弱|只加强/);
  assert.match(prompt, /保留已经满意的部分/);
  assert.match(prompt, /唇色更偏豆沙/);
  assert.match(prompt, /只有问题涉及头发时才修改头发/);
  assert.match(prompt, /若人物已不像本人，请从图1重新编辑/);
});

test("其他问题不能扩大只换妆和分步首轮的编辑范围，说明最多500字", () => {
  for (const plan of [createChatGPTMakeupPlan(base), createChatGPTMakeupPlan({ ...base, includeHair: true, hairWorkflow: "staged" })]) {
    const prompt = createMakeupCorrectionPrompt(plan, "other", "眼".repeat(600));
    assert.ok(prompt.includes("眼".repeat(500)));
    assert.ok(!prompt.includes("眼".repeat(501)));
    assert.match(prompt, /本轮允许的编辑范围是妆面，保持原发型不变/);
    assert.match(prompt, /不擅自扩大修改范围/);
  }
});

test("无参考时纠偏使用两张图，不要求虚构的第三张", () => {
  const prompt = createMakeupCorrectionPrompt(createChatGPTMakeupPlan({ ...base, reference: null }), "too-subtle");
  assert.match(prompt, /图2＝上一张不满意的结果/);
  assert.doesNotMatch(prompt, /图3/);
});

test("纠偏保留自选补充与浓淡要求，不把用户偏好退回基础卡片", () => {
  const plan = createChatGPTMakeupPlan({ ...base, style: bronze, customName: "豆沙猫系妆", extraInstructions: "豆沙唇，不用肉桂棕", transferMode: "adapted", preferences: { ...DEFAULT_PREFERENCES, intensity: "light" } });
  const correction = createMakeupCorrectionPrompt(plan, "wrong-colors");
  assert.match(correction, /豆沙唇，不用肉桂棕/);
  assert.match(correction, /自选妆容“豆沙猫系妆”优先于冲突的基础风格/);
  assert.match(correction, /继续遵守已选浓淡：轻透自然/);
});

test("长度有界，空名称回到风格，区域目标始终可用", () => {
  assert.equal(createChatGPTMakeupPlan({ ...base, customName: "   " }).title, base.style.name);
  const plan = createChatGPTMakeupPlan({ ...base, customName: "妆".repeat(100), extraInstructions: "喜".repeat(1200), placementSteps: Array(8).fill("位置") });
  assert.equal(plan.title.length, 60);
  assert.ok(plan.prompt.includes("喜".repeat(1000)));
  assert.ok(!plan.prompt.includes("喜".repeat(1001)));
  assert.ok(!plan.prompt.includes(Array(9).fill("位置").join("；")));
  assert.equal(getMakeupVisualTargets({ ...base.style, id: "future" }).length, 4);
});

test("完整妆发模式不能残留保留原发型的冲突命令，铜棕目标含盘发与卷碎发", () => {
  const plan = createChatGPTMakeupPlan({ ...base, style: bronze, includeHair: true, hairReference: true });
  assert.equal(plan.editsHair, true);
  assert.equal(plan.hairWorkflow, "combined");
  assert.equal(plan.hairPrompt, null);
  assert.match(plan.prompt, /本轮同时完成妆容和发型/);
  assert.match(plan.prompt, /不能只 PS 妆面/);
  assert.match(plan.prompt, /后上方松散盘发/);
  assert.match(plan.prompt, /松散 S 卷/);
  assert.match(plan.prompt, /允许迁移头发造型/);
  assert.doesNotMatch(plan.prompt, /本轮只改变妆面|保持原发型、发色和发际线不变|不要顺带修改头发/);
});

test("十四款发型都明确分缝、蓬松、纹理、脸周和收发方式", () => {
  assert.equal(Object.keys(HAIR_PRESETS).length, 14);
  for (const [hairPresetId, preset] of Object.entries(HAIR_PRESETS)) {
    assert.equal(preset.details.length, 5);
    const plan = createChatGPTMakeupPlan({ ...base, includeHair: true, hairPresetId, hairDirection: preset.label });
    for (const detail of preset.details) assert.ok(plan.prompt.includes(detail));
  }
});

test("发色默认保持，参考发色仅明确选择时迁移；发型补充有限长", () => {
  const baseHair = { ...base, style: bronze, includeHair: true, hairReference: true };
  assert.match(createChatGPTMakeupPlan(baseHair).prompt, /发色与原发际线位置保留/);
  const color = createChatGPTMakeupPlan({ ...baseHair, hairColor: "reference", hairExtra: "卷".repeat(650) });
  assert.match(color.prompt, /已明确选择参考发色/);
  assert.ok(color.prompt.includes("卷".repeat(500)));
  assert.ok(!color.prompt.includes("卷".repeat(501)));
});

test("自选参考的发型按实际图片结构描述，不强加项目模特盘发", () => {
  const plan = createChatGPTMakeupPlan({ ...base, style: bronze, includeHair: true, hairReference: true, reference: { fileName: "my-hair.png", label: "我的参考", isCustom: true } });
  assert.match(plan.prompt, /图2实际分缝位置/);
  assert.match(plan.prompt, /图2若盘发或扎发/);
  assert.doesNotMatch(plan.prompt, /后上方松散盘发/);
});

test("分步的第二轮使用第三张参考，不把已确认妆后图误作参考模特", () => {
  const plan = createChatGPTMakeupPlan({ ...base, style: bronze, includeHair: true, hairWorkflow: "staged", hairReference: true, hairColor: "reference" });
  assert.equal(plan.editsHair, false);
  assert.match(plan.hairPrompt, /图3是原先的妆发参考/);
  assert.match(plan.hairPrompt, /参考图3头发本身/);
  assert.doesNotMatch(plan.hairPrompt, /参考图2头发本身/);
});

test("头发纠偏只改头发，不授权模式则不擅自换发型", () => {
  const full = createChatGPTMakeupPlan({ ...base, style: bronze, includeHair: true, hairReference: true });
  const correction = createMakeupCorrectionPrompt(full, "hair-unchanged");
  assert.match(correction, /以图3已经正确的妆面为基础/);
  assert.match(correction, /本轮只修改头发/);
  assert.match(correction, /保留已正确的眼颊唇配色/);
  assert.doesNotMatch(correction, /保留原发型/);
  assert.match(createMakeupCorrectionPrompt(createChatGPTMakeupPlan(base), "hair-unchanged"), /未授权修改头发/);
});

test("五种脸周修饰方案有明确位置，自动选项依据实际比例而非固定给同一套", () => {
  assert.equal(Object.keys(CONTOUR_PRESETS).length, 5);
  assert.equal(recommendedContour({ ...metrics, faceRatio: 1.34 }), "horizontal");
  assert.equal(recommendedContour({ ...metrics, faceRatio: 1.1 }), "lift");
  assert.equal(recommendedContour({ ...metrics, jawRatio: .83 }), "jaw");
  for (const [contourPresetId, preset] of Object.entries(CONTOUR_PRESETS)) {
    const plan = createChatGPTMakeupPlan({ ...base, contourPresetId });
    for (const detail of preset.details) assert.ok(plan.prompt.includes(detail));
    assert.match(plan.prompt, /不移动五官或重塑脸型/);
  }
});

test("新增十二款的图片生成提示与网页妆发目标使用同一配方，不换名套通用妆", () => {
  const manifest = JSON.parse(readFileSync(new URL("../assets/reference-generation/2026-09-30-prompts.json", import.meta.url), "utf8"));
  assert.equal(manifest.styles.length, 12);
  for (const brief of manifest.styles) {
    const style = MAKEUP_STYLES.find((item) => item.id === brief.id);
    assert.ok(style, brief.id);
    assert.equal(style.name, brief.name);
    const plan = createChatGPTMakeupPlan({ ...base, style, includeHair: true, hairReference: true });
    assert.equal(plan.reference.fileName, style.id + ".webp");
    assert.match(plan.prompt, /图2＝/);
    assert.match(plan.prompt, /风格一致性/);
    assert.match(plan.prompt, /腮红色相、质地与主要走向优先/);
    assert.match(plan.prompt, /不能只换唇色/);
    for (const target of style.visualTargets) {
      assert.ok(brief.prompt.includes(target), brief.id + ": asset prompt");
      assert.ok(plan.prompt.includes(target), brief.id + ": editing prompt");
    }
    for (const detail of HAIR_PRESETS[style.hairPreset].details) {
      assert.ok(brief.prompt.includes(detail), brief.id + ": asset hairstyle");
      assert.ok(plan.prompt.includes(detail), brief.id + ": editing hairstyle");
    }
  }
});
