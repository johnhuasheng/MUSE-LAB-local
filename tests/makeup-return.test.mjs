import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES } from "../lib/makeup-catalog.ts";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  return nextResolve(specifier, context);
} });
const { createChatGPTMakeupPlan } = await import("../lib/chatgpt-makeup-plan.ts");
const { makeupReturnRules, makeupReturnChecksPassed, returnCorrectionPrompt } = await import("../lib/makeup-return.ts");
const base = { style: MAKEUP_STYLES.find(style => style.id === "lilac-liner"), preferences: DEFAULT_PREFERENCES, hairDirection: "松散盘发", includeHair: true };
const checks = { identity: true, makeup: true, scene: true, hair: false };

test("分步第一轮核对妆面，第二轮须有已确认妆后图并核对头发", () => {
  const plan = createChatGPTMakeupPlan({ ...base, hairWorkflow: "staged" });
  assert.ok(makeupReturnChecksPassed(makeupReturnRules(plan, "makeup", false), checks));
  assert.equal(makeupReturnRules(plan, "hair", false).allowed, false);
  const second = makeupReturnRules(plan, "hair", true);
  assert.equal(second.preservesMakeup, true);
  assert.equal(makeupReturnChecksPassed(second, checks), false);
  assert.ok(makeupReturnChecksPassed(second, { ...checks, hair: true }));
  for (const missing of ["identity", "makeup", "scene", "hair"]) assert.equal(makeupReturnChecksPassed(second, { ...checks, hair: true, [missing]: false }), false);
});

test("合并妆发仍需四项、只换妆需三项，两者不能冒用第二轮", () => {
  for (const includeHair of [true, false]) {
    const plan = createChatGPTMakeupPlan({ ...base, includeHair, hairWorkflow: "combined" });
    assert.equal(makeupReturnChecksPassed(makeupReturnRules(plan, "makeup", false), checks), !includeHair);
    assert.equal(makeupReturnRules(plan, "hair", true).allowed, false);
  }
});

test("第一轮纠偏不擅自解锁发型，第二轮纠偏正确区分四张图", () => {
  const plan = createChatGPTMakeupPlan({ ...base, hairWorkflow: "staged" });
  assert.match(returnCorrectionPrompt(plan, "makeup", "hair-unchanged"), /未授权修改头发/);
  const second = returnCorrectionPrompt(plan, "hair", "hair-unchanged");
  assert.match(second, /图1＝本人原照片/);
  assert.match(second, /图2＝已经满意并确认的本人妆后图/);
  assert.match(second, /图3＝.+仅提供已确认的发型结构/);
  assert.match(second, /图4＝本次不满意的发型结果/);
  assert.match(second, /不重新化妆/);
  assert.equal(returnCorrectionPrompt(plan, "hair", "too-subtle"), "");
  assert.equal(returnCorrectionPrompt(plan, "hair", "wrong-colors"), "");
  assert.equal(returnCorrectionPrompt(plan, "hair", "expected"), "");
  assert.equal(returnCorrectionPrompt(plan, "hair", "other", "  "), "");
  assert.match(returnCorrectionPrompt(plan, "hair", "other", "发束挡眼睛，请露出眼睛"), /发束挡眼睛，请露出眼睛/);
});

test("关闭参考时第二轮只有三张图，身份和光线纠偏仍保留满意妆面", () => {
  const plan = createChatGPTMakeupPlan({ ...base, hairWorkflow: "staged", reference: null });
  for (const issue of ["hair-unchanged", "identity-drift", "lighting-drift", "other"]) {
    const prompt = returnCorrectionPrompt(plan, "hair", issue, "只整理头发碎丝");
    assert.match(prompt, /图3＝本次不满意的发型结果/);
    assert.doesNotMatch(prompt, /图4|图3＝.+发型结构/);
    assert.match(prompt, /图2已经满意的眼、眉、颊、唇/);
    assert.match(prompt, /不瘦脸、不放大眼睛、不换脸或改变年龄/);
  }
});

test("第二轮纠偏保留明确发色范围与发型补充，不退回通用造型", () => {
  for (const hairColor of ["keep", "reference"]) {
    const plan = createChatGPTMakeupPlan({ ...base, hairWorkflow: "staged", hairColor, hairExtra: "耳前留两束弯发，不加刘海" });
    const prompt = returnCorrectionPrompt(plan, "hair", "hair-unchanged");
    assert.ok(prompt.includes(plan.hairPrompt));
    assert.match(prompt, /耳前留两束弯发，不加刘海/);
  }
});
