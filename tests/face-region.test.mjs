import assert from "node:assert/strict";
import test from "node:test";
import { faceRegion, projectRegionPoints, compareRegionMetrics } from "../lib/face-region.ts";

const points = Array.from({ length: 478 }, (_, index) => ({ x: index % 2 ? .6 : .4, y: index % 3 ? .65 : .3, z: .1, visibility: .8 }));
const metrics = { faceRatio: 1.2, jawRatio: .75, templeRatio: .85, eyeSpacing: .26, eyeSpan: .2 };

test("人脸局部裁剪用原尺寸像素且边界不越过图片", () => {
  const region = faceRegion(points, 320, 480);
  assert.deepEqual(region, { x: 113, y: 107, width: 94, height: 242 });
  const edge = faceRegion(points.map(p => ({ ...p, x: p.x - .4, y: p.y - .3 })), 320, 480);
  assert.equal(edge.x, 0); assert.equal(edge.y, 0);
  assert.ok(edge.width <= 320 && edge.height <= 480);
});

test("局部关键点重新投影保留横纵与深度的原图坐标和其他字段", () => {
  const input = [{ x: .25, y: .75, z: .1, visibility: .8 }];
  const projected = projectRegionPoints(input, { x: 50, y: 60, width: 100, height: 200 }, 500, 800)[0];
  assert.equal(projected.x, .15); assert.equal(projected.y, .2625); assert.ok(Math.abs(projected.z - .02) < 1e-12);
  assert.equal(projected.visibility, .8); assert.equal(input[0].x, .25);
});

test("非有限、缺失人脸关键点或无尺寸不会创建局部图片", () => {
  assert.equal(faceRegion([], 320, 480), null);
  assert.equal(faceRegion(points, 0, 480), null);
  assert.equal(faceRegion(points, NaN, 480), null);
  assert.equal(faceRegion(points.map(p => ({ ...p, x: NaN })), 320, 480), null);
  assert.equal(faceRegion(points.map(p => ({ ...p, x: 2, y: 2 })), 320, 480), null);
});

test("整图和人脸局部交叉检查比例，拒绝显著轮廓与眼部漂移", () => {
  assert.equal(compareRegionMetrics(metrics, { ...metrics, faceRatio: 1.23, eyeSpacing: .27 }).status, "consistent");
  for (const shift of [{ faceRatio: 1.4 }, { jawRatio: .9 }, { templeRatio: .7 }, { eyeSpacing: .4 }, { eyeSpan: .3 }]) assert.equal(compareRegionMetrics(metrics, { ...metrics, ...shift }).status, "unstable");
  assert.equal(compareRegionMetrics(metrics, { ...metrics, jawRatio: NaN }).status, "unavailable");
});
