import assert from "node:assert/strict";
import test from "node:test";
import { assessPhotoQuality } from "../lib/photo-quality.ts";
const good = { width: 1024, height: 1536, brightness: 130, contrast: 24, faceArea: .3, facePixelWidth: 520, tilt: 1, perspectiveRatio: .95 };

test("质量正常时保留本地比例入口，内部检查分数不代表适配准确率", () => {
  const report = assessPhotoQuality(good);
  assert.equal(report.geometryReliable, true);
  assert.equal(report.label, "照片质量良好");
  assert.equal(report.score, 99);
  assert.match(report.notes.join(" "), /正脸清晰/);
});

test("倾斜超过门限时即使内部质量分数较高也不显示可靠比例结论", () => {
  assert.equal(assessPhotoQuality({ ...good, tilt: 12 }).geometryReliable, true);
  const report = assessPhotoQuality({ ...good, tilt: 12.01 });
  assert.ok(report.score >= 68);
  assert.equal(report.geometryReliable, false);
  assert.match(report.label, /比例证据受限/);
  assert.match(report.notes.join(" "), /暂停自动轮廓与比例加分/);
});

test("鼻部不对称不单独强判侧脸，双证据与严重透视仍受限", () => {
  assert.equal(assessPhotoQuality({ ...good, perspectiveRatio: .65 }).geometryReliable, true);
  assert.equal(assessPhotoQuality({ ...good, perspectiveRatio: .649, eyeWidthBalance: .9 }).geometryReliable, true);
  assert.equal(assessPhotoQuality({ ...good, perspectiveRatio: .64, eyeWidthBalance: .7 }).geometryReliable, false);
  assert.equal(assessPhotoQuality({ ...good, perspectiveRatio: .39, eyeWidthBalance: .9 }).geometryReliable, false);
  assert.equal(assessPhotoQuality({ ...good, facePixelWidth: 220 }).geometryReliable, true);
  assert.equal(assessPhotoQuality({ ...good, facePixelWidth: 219 }).geometryReliable, false);
  assert.equal(assessPhotoQuality({ ...good, facePixelWidth: 219, regionCheck: "consistent" }).geometryReliable, true);
});

test("清晰压缩正脸的重叠细节警告不再累加成无法分析，严重欠曝仍暂停", () => {
  const compressed = assessPhotoQuality({ ...good, width: 570, height: 710, facePixelWidth: 290, contrast: 5, perspectiveRatio: .61, eyeWidthBalance: .89 });
  assert.equal(compressed.geometryReliable, true);
  assert.ok(compressed.notes.length >= 3); assert.deepEqual(compressed.blockers, []);
  assert.match(compressed.notes.join(" "), /不据此强判侧脸/);
  assert.equal(assessPhotoQuality({ ...good, brightness: 29 }).geometryReliable, false);
});

test("轻度细节警告不冒充最佳质量，严重多项受限暂停比例", () => {
  const mild = assessPhotoQuality({ ...good, contrast: 5 });
  assert.equal(mild.geometryReliable, true);
  assert.match(mild.label, /细节可能受限/);
  const weak = assessPhotoQuality({ ...good, width: 400, height: 500, brightness: 25, contrast: 2, faceArea: .04, facePixelWidth: 180, tilt: 28, perspectiveRatio: .3 });
  assert.equal(weak.geometryReliable, false);
  assert.equal(weak.score, 45);
  assert.match(weak.label, /补拍正脸/);
});

test("鼻部非阻断提醒不会在头部倾斜或像素受限时承诺可用比例", () => {
  for (const limit of [{ tilt: 14 }, { facePixelWidth: 80 }, { brightness: 25 }]) {
    const report = assessPhotoQuality({ ...good, perspectiveRatio: .55, eyeWidthBalance: .9, ...limit });
    assert.equal(report.geometryReliable, false);
    assert.match(report.notes.join(" "), /不据此强判侧脸/);
    assert.doesNotMatch(report.notes.join(" "), /保留初步比例分析/);
    assert.match(report.notes.join(" "), /暂停自动轮廓与比例加分/);
  }
});

test("96到219像素的清晰单脸仅在局部比例核对一致后提供初步参考，不把放大当作新增细节", () => {
  for (const facePixelWidth of [96, 114, 143, 189, 219]) {
    const limited = { ...good, width: 320, height: 480, faceArea: .1, facePixelWidth };
    assert.equal(assessPhotoQuality(limited).geometryReliable, false);
    for (const regionCheck of ["unavailable", "unstable"]) assert.equal(assessPhotoQuality({ ...limited, regionCheck }).geometryReliable, false);
    const report = assessPhotoQuality({ ...limited, regionCheck: "consistent", regionDelta: .012 });
    assert.equal(report.geometryReliable, true);
    assert.equal(report.geometryTier, "preliminary");
    assert.match(report.label, /初步轮廓参考/);
    assert.match(report.notes.join(" "), /不是精确脸型识别.*不会补出真实细节/);
    assert.deepEqual(report.blockers, []);
  }
});

test("极少原始像素、二次测量差异、严重曝光与姿态不会因裁剪核对一致而被放行", () => {
  const stable = { ...good, regionCheck: "consistent", regionDelta: .01 };
  assert.equal(assessPhotoQuality({ ...stable, facePixelWidth: 95.9 }).geometryReliable, false);
  assert.equal(assessPhotoQuality({ ...stable, regionCheck: "unstable" }).geometryReliable, false);
  for (const limit of [{ tilt: 13 }, { brightness: 29 }, { brightness: 243 }, { perspectiveRatio: .39 }]) assert.equal(assessPhotoQuality({ ...stable, ...limit }).geometryReliable, false);
  const tiny = assessPhotoQuality({ ...stable, facePixelWidth: 80 });
  assert.doesNotMatch(tiny.label, /补拍正脸/);
  assert.match(tiny.recoveryHint, /原始照片.*放大不会增加真实细节/);
  assert.match(tiny.blockers.join(" "), /80.*96/);
});

test("正常尺寸不要求重复定位，小脸占比自身不等于测量失败", () => {
  const report = assessPhotoQuality({ ...good, faceArea: .05 });
  assert.equal(report.geometryReliable, true);
  assert.equal(report.geometryTier, "standard");
});

test("不可能的像素、占比和投影数值不进入初步几何结论", () => {
  for (const limit of [{ facePixelWidth: 0 }, { faceArea: 0 }, { faceArea: 1.1 }, { perspectiveRatio: -1 }, { eyeWidthBalance: 1.2 }, { brightness: 256 }, { contrast: -1 }, { regionDelta: NaN }]) assert.equal(assessPhotoQuality({ ...good, ...limit }).geometryReliable, false);
});

test("分区找回的单脸必须有局部比例一致证据，即使原始脸宽很大也只作初步参考", () => {
  const recovered = { ...good, detectionRoute: "search", searchRegionCount: 25 };
  assert.equal(assessPhotoQuality(recovered).geometryReliable, false);
  assert.equal(assessPhotoQuality({ ...recovered, regionCheck: "unavailable" }).geometryReliable, false);
  const stable = assessPhotoQuality({ ...recovered, regionCheck: "consistent", regionDelta: .01 });
  assert.equal(stable.geometryReliable, true); assert.equal(stable.geometryTier, "preliminary");
  assert.match(stable.notes.join(" "), /整图初次未找到人脸.*25.*不改变原图尺寸或像素/);
  const unstable = assessPhotoQuality({ ...recovered, regionCheck: "unstable" });
  assert.match(unstable.blockers.join(" "), /分区定位与二次人脸局部/);
});

test("NaN、无穷或无有效尺寸不会被解释为良好照片", () => {
  for (const key of Object.keys(good)) for (const value of [NaN, Infinity, -Infinity]) {
    const report = assessPhotoQuality({ ...good, [key]: value });
    assert.equal(report.geometryReliable, false, key);
    assert.match(report.label, /证据受限/);
  }
  assert.equal(assessPhotoQuality({ ...good, width: 0 }).geometryReliable, false);
  assert.equal(assessPhotoQuality({ ...good, height: 0 }).geometryReliable, false);
});
