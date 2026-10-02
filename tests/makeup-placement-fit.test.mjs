import assert from "node:assert/strict";
import test from "node:test";
import { MAKEUP_STYLES, DEFAULT_PREFERENCES, rankMakeupStyles } from "../lib/makeup-catalog.ts";
import { FACE_SHAPE_PROFILES } from "../lib/face-shape-fit.ts";
import { FACE_FULLNESS_PROFILES, combineFaceFit } from "../lib/face-fullness-fit.ts";
import { makeupPlacementFit, referenceBlushDirection } from "../lib/makeup-placement-fit.ts";
const metrics = { faceRatio: 1.2, lowerFace: .38, eyeSpacing: .25, eyeSpan: .2, noseWidth: .2, mouthWidth: .4, lipFullness: .1, jawRatio: .75 };
const style = id => MAKEUP_STYLES.find(item => item.id === id);

test("腮红走向只读正向颊部配方，不从眼线或禁止示例借方向", () => {
  assert.equal(referenceBlushDirection("玫棕腮红横向展开，不斜上拉到太阳穴"), "horizontal");
  assert.equal(referenceBlushDirection("裸桃颊斜上柔化，避免横向铺满面中"), "lift");
  assert.equal(makeupPlacementFit(style("cat-eye"), "long").status, "reposition");
  assert.equal(makeupPlacementFit(style("bronze-terra"), "round").status, "reposition");
  assert.equal(makeupPlacementFit(style("bronze-terra"), "long").status, "aligned");
});
test("全目录×21布局保留配方并提供具体调整，不移动本人脸型", () => {
  for (const item of MAKEUP_STYLES) for (const shape of FACE_SHAPE_PROFILES) for (const volume of FACE_FULLNESS_PROFILES) {
    const fit = makeupPlacementFit(item, shape.id, volume.id);
    if (item.id === "apricot-under-eye-blush") {
      assert.match(fit.personal, /高颧横短.*不转成太阳穴斜拉/);
      assert.equal(fit.ruleBonus, 0);
    } else assert.equal(fit.personal, combineFaceFit(shape.id, volume.id).blush);
    assert.ok(fit.reference); assert.ok(fit.source.includes(shape.label));
    assert.ok(fit.changes.some(note => /身份保持/.test(note)));
    if (fit.status === "reposition") assert.ok(fit.changes.some(note => /保留色相、饱和度和质地/.test(note)));
    if (volume.id === "lean") assert.ok(fit.changes.some(note => /不叠深修容/.test(note)));
  }
});
test("相同妆色标签下优先更少重排的原走向，不通过增加标签数量吃分", () => {
  const base = style("milk-tea-rose");
  const catalog = [
    { ...base, id: "horizontal", visualTargets: ["棕眼", "原眉", "玫棕颊横向展开", "玫棕缎唇"] },
    { ...base, id: "lift", visualTargets: ["棕眼", "原眉", "玫棕颊斜上收束", "玫棕缎唇"] },
  ];
  assert.equal(rankMakeupStyles(metrics, DEFAULT_PREFERENCES, catalog, "long")[0].id, "horizontal");
  assert.equal(rankMakeupStyles(metrics, DEFAULT_PREFERENCES, catalog, "round")[0].id, "lift");
});
test("没有确认轮廓不增加布局分；弱几何仍允许本人手动选择且不推断体重", () => {
  const unknown = makeupPlacementFit(style("bronze-terra"), null);
  assert.equal(unknown.status, "unconfirmed"); assert.equal(unknown.ruleBonus, 0);
  const volume = makeupPlacementFit(style("bronze-terra"), null, "full");
  assert.equal(volume.ruleBonus, 0); assert.match(volume.source, /轮廓尚未确定/);
  const manual = rankMakeupStyles(metrics, DEFAULT_PREFERENCES, MAKEUP_STYLES, "round", "full", { geometryReliable: false });
  assert.ok(manual.every(item => item.placementFit.source.includes("圆形")));
  assert.ok(manual.every(item => item.reasons[0].includes("圆形")));
});

test("参考颊部没有明确走向时不冒充已对齐，也不因为鹅蛋形而加布局分", () => {
  const unknownDirection = { ...style("milk-tea-rose"), visualTargets: ["棕眼", "原眉", "冷玫腮红，让眼部成为重点", "玫棕缎唇"] };
  for (const shape of FACE_SHAPE_PROFILES) {
    const fit = makeupPlacementFit(unknownDirection, shape.id, "balanced");
    assert.equal(fit.status, "adjustable"); assert.equal(fit.ruleBonus, 0);
    assert.match(fit.label, /走向未定/); assert.ok(fit.reason.includes(shape.label));
    assert.equal(fit.reference, unknownDirection.visualTargets[2]);
  }
});
