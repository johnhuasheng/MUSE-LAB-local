import assert from "node:assert/strict";
import test from "node:test";
import { faceSearchRegions, searchViewSize, completeRegionFace, mergeFaceCandidate } from "../lib/face-search.ts";

function fixture(x = .3, y = .3) {
  const points = Array.from({ length: 478 }, () => ({ x: x + .1, y: y + .1, z: .01 }));
  points[10] = { x: x + .1, y, z: .01 };
  points[152] = { x: x + .1, y: y + .3, z: .01 };
  points[234] = { x, y: y + .15, z: .01 };
  points[454] = { x: x + .2, y: y + .15, z: .01 };
  return points;
}

test("大型原图分区重叠覆盖完整画面，最多25个原尺寸取景", () => {
  for (const [width, height] of [[3000, 2000], [1501, 960], [960, 1501], [24000, 18000]]) {
    const regions = faceSearchRegions(width, height);
    assert.ok(regions.length <= 25 && regions.length >= 9);
    assert.deepEqual(regions[0], { x: 0, y: 0, width: Math.ceil(width / (width >= 2000 ? 3 : 2)), height: Math.ceil(height / (height >= 2000 ? 3 : 2)) });
    for (const region of regions) assert.ok(region.x >= 0 && region.y >= 0 && region.x + region.width <= width && region.y + region.height <= height);
    for (let x = 0; x <= width; x += Math.max(1, Math.floor(width / 37))) for (let y = 0; y <= height; y += Math.max(1, Math.floor(height / 37))) assert.ok(regions.some(r => x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height));
    assert.ok(regions.some(r => r.x + r.width === width && r.y + r.height === height));
  }
});

test("低分辨率或无效尺寸不会靠放大与分区冒充新增信息", () => {
  for (const [width, height] of [[320, 400], [640, 640], [0, 1400], [NaN, 1400], [1000, Infinity]]) assert.deepEqual(faceSearchRegions(width, height), []);
});

test("超大分区画布限制最长边2048，正常分区不放大且比例保留", () => {
  assert.deepEqual(searchViewSize({ x: 0, y: 0, width: 8000, height: 6000 }), { width: 2048, height: 1536 });
  assert.deepEqual(searchViewSize({ x: 0, y: 0, width: 6000, height: 8000 }), { width: 1536, height: 2048 });
  assert.deepEqual(searchViewSize({ x: 100, y: 80, width: 1000, height: 667 }), { width: 1000, height: 667 });
  assert.deepEqual(searchViewSize({ x: 0, y: 0, width: 120, height: 150 }), { width: 120, height: 150 });
});

test("局部视图裁掉脸部核心边界时不作为完整脸候选", () => {
  assert.equal(completeRegionFace(fixture()), true);
  const clipped = fixture(); clipped[234].x = .001;
  assert.equal(completeRegionFace(clipped), false);
  assert.equal(completeRegionFace(fixture().slice(0, 200)), false);
  const invalid = fixture(); invalid[33].z = NaN;
  assert.equal(completeRegionFace(invalid), false);
});

test("重叠取景里的同一脸只计一次，独立位置与邻近人脸仍保持多人", () => {
  const first = fixture();
  const list = [first];
  assert.equal(mergeFaceCandidate(list, fixture(.305, .305)), list);
  assert.equal(mergeFaceCandidate(list, fixture(.65, .6)).length, 2);
  assert.equal(mergeFaceCandidate(list, fixture(.39, .3)).length, 2);
  assert.equal(mergeFaceCandidate(list, []), list);
  assert.deepEqual(first, fixture());
});
