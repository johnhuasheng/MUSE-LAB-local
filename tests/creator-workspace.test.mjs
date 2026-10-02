import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CREATOR_REFERENCES, filterCreatorReferences, creatorEvidenceLabel } from '../lib/creator-references.ts';
import { MAKEUP_STYLES } from '../lib/makeup-catalog.ts';
import { groupCatalogFamilies, makeupFamilyKey } from '../lib/catalog-families.ts';
import { REFERENCE_DEPTH_REVIEWS } from '../lib/reference-depth-reviews.ts';
import { referenceDepth, referenceDepthLabel, filterCatalogComplexion, catalogComplexionCounts } from '../lib/catalog-complexion.ts';
import { referenceComplexionDistance, orderComparableReferences } from '../lib/reference-complexion.ts';

test('原帖唯一、仅主平台直达详情页；不以搜索/聚合页冒充作品，不下载博主媒体', () => {
  assert.equal(CREATOR_REFERENCES.length, 11);
  assert.equal(new Set(CREATOR_REFERENCES.map(item => item.url)).size, 11);
  for (const entry of CREATOR_REFERENCES) {
    assert.match(entry.url, /^https:\/\/(www\.douyin\.com\/video\/\d+|www\.weibo\.com\/\d+\/[A-Za-z0-9]+)$/);
    assert.ok(entry.author && entry.summary && entry.limitation);
    assert.equal('image' in entry, false);
    assert.match(creatorEvidenceLabel(entry), /未观看|原页受限/);
    if (!['public-document', 'public-caption'].includes(entry.evidence)) assert.deepEqual(entry.steps, []);
  }
});
test('源文稿摘要与元信息级别分开，全文未读不能补写步骤', () => {
  const whole = filterCreatorReferences('通勤', 'whole', '抖音');
  assert.ok(whole.length > 0 && whole.every(item => item.topic === 'whole'));
  const hair = filterCreatorReferences('低丸子', 'hair', '抖音');
  assert.deepEqual(hair.map(item => item.id), ['low-bun-xiaochen']);
  assert.ok(hair[0].steps.length === 4 && hair[0].commercial);
  assert.deepEqual(filterCreatorReferences('低丸子头', 'brows', 'all'), []);
  assert.deepEqual(filterCreatorReferences('不存在的风格', 'all', 'all'), []);
});
test('同配方合并只整理入口，所有原图原对象与不同技法的变体都保留', () => {
  const before = JSON.stringify(MAKEUP_STYLES);
  const families = groupCatalogFamilies(MAKEUP_STYLES);
  assert.ok(families.length < MAKEUP_STYLES.length);
  assert.equal(families.flatMap(group => group.variants).length, MAKEUP_STYLES.length);
  assert.equal(new Set(families.flatMap(group => group.variants.map(item => item.id))).size, MAKEUP_STYLES.length);
  assert.ok(families.every(group => group.variants.every(item => makeupFamilyKey(item) === makeupFamilyKey(group.primary))));
  assert.equal(JSON.stringify(MAKEUP_STYLES), before);
  assert.notEqual(makeupFamilyKey(MAKEUP_STYLES.find(item => item.id === 'rose-lower-lip-glow')), makeupFamilyKey(MAKEUP_STYLES.find(item => item.id === 'rose-date')));
});
test('深棕参考的人工复核优先于旧亮度错分，并与相近排序使用同一个档位', () => {
  for (const id of ['grey-office','espresso-matte','sixties-mod','silver-thread','caramel-inner-glow']) {
    assert.equal(referenceDepth(id), 'deep');
    assert.match(referenceDepthLabel(id), /人工复核/);
    const target = {lightness:42,depth:'deep',source:'manual'};
    assert.equal(referenceComplexionDistance(id, target), 0);
    assert.equal(filterCatalogComplexion([{id}], 'near', target).length, 1);
    assert.equal(filterCatalogComplexion([{id}], 'near', {...target,depth:'light'}).length, 0);
  }
  assert.equal(orderComparableReferences([{id:'rosy-clean',ruleScore:12},{id:'grey-office',ruleScore:9}],{lightness:42,depth:'deep',source:'manual'})[0].id,'grey-office');
});
test('复核标记对应真实款式，不修改采样文件、不按身份强填未知，也不伪造很深覆盖', () => {
  for (const id of Object.keys(REFERENCE_DEPTH_REVIEWS)) assert.ok(MAKEUP_STYLES.some(item => item.id === id));
  assert.equal(referenceDepth('bronze-terra'), 'unknown');
  assert.equal(referenceDepth('missing-style'), 'unknown');
  const counts = catalogComplexionCounts(MAKEUP_STYLES);
  assert.ok(counts.deep >= 20);
  assert.equal(['very-light','light','light-medium','medium','deep','very-deep','unknown'].reduce((total,key)=>total+counts[key],0),MAKEUP_STYLES.length);
});
test('工作区为原生按钮，可访问控制对应面板；非活动页面隐藏，导回与选妆不自动触发', async () => {
  const source = await readFile(new URL('../app/beauty-lab.tsx', import.meta.url), 'utf8');
  for (const id of ['analysis','discover','studio','tutorials']) assert.ok(source.includes(`workspaceView !== '${id}'`));
  assert.match(source, /aria-pressed=\{workspaceView === id\} aria-controls=\{panel\}/);
  assert.match(source, /setWorkspaceView\('analysis'\);\s*setStatus\("ready"\)/);
  assert.match(source, /showCatalogVariants \? visibleCatalog : catalogFamilies\.map/);
  assert.match(source, /group\.variants\.find\(item => item.id === activeStyleId\)/);
  assert.match(source, /<CreatorLibrary \/>/);
  const css = await readFile(new URL('../app/workspace-redesign.css',import.meta.url),'utf8');
  assert.match(css,/\[hidden\].*display: none !important/);
  assert.match(css,/max-width: 560px/);
});
test('紫色主操作白字具有足够对比；六档示意色卡与上传照片分开', async () => {
  const linear = v => v/255 <= .04045 ? v/255/12.92 : ((v/255+.055)/1.055)**2.4;
  const luminance = [0x71,0x44,0xc7].map(linear).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
  assert.ok(1.05/(luminance+.05) >= 4.5);
  const source = await readFile(new URL('../components/complexion-fit.tsx',import.meta.url),'utf8');
  assert.match(source,/用色卡校正参考深浅/);
  assert.match(source,/不是粉底色号/);
});
