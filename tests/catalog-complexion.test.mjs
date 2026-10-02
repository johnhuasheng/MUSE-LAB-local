import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { referenceDepth, filterCatalogComplexion, catalogComplexionCounts } from "../lib/catalog-complexion.ts";
import { MAKEUP_STYLES, filterMakeupCatalog } from "../lib/makeup-catalog.ts";
const sample = value => ({ usable: true, lightness: value });

test("六档图库深浅使用实际L*边界，不按人物提示、名称或身份猜测", () => {
  const data = Object.fromEntries([80, 70, 60, 48, 35, 34.9].map((v,i) => [String(i), sample(v)]));
  assert.deepEqual(Object.keys(data).map(id => referenceDepth(id,data)), ["very-light","light","light-medium","medium","deep","very-deep"]);
});
test("无采样、受限、非有限数和越界值都单列未知", () => {
  for (const item of [undefined, {usable:false,lightness:77},sample(null),sample(NaN),sample(Infinity),sample(-1),sample(101)]) assert.equal(referenceDepth("fixture", { fixture:item }),"unknown");
});
test("相近筛选要求同一浏览档位，不再混用明度差；未知不补数，关闭为空", () => {
  const data={a:sample(75),b:sample(84.9),c:sample(85),d:sample(65),e:{usable:false,lightness:75}};
  const styles=Object.keys(data).map(id=>({id})); const target={lightness:75,depth:"light",source:"manual"};
  assert.deepEqual(filterCatalogComplexion(styles,"near",target,data).map(s=>s.id),["a"]);
  assert.deepEqual(filterCatalogComplexion(styles,"near",null,data),[]);
  assert.equal(filterCatalogComplexion(styles,"unknown",target,data).length,1);
});
test("计数跟随风格和关键词候选，六档加未知等于该候选总数", () => {
  for (const query of ["", "棕", "粉色内角"]) {
    const candidates=filterMakeupCatalog(MAKEUP_STYLES,query,"all","eastasia","name");
    const counts=catalogComplexionCounts(candidates);
    assert.equal(counts.all,candidates.length);
    assert.equal(["very-light","light","light-medium","medium","deep","very-deep","unknown"].reduce((sum,id)=>sum+counts[id],0),counts.all);
  }
});
test("筛选只返回原样对象、不重排规则或修改已选款", () => {
  const styles=[{id:"a",approved:true},{id:"b",approved:false}];const original=structuredClone(styles);
  const filtered=filterCatalogComplexion(styles,"light",null,{a:sample(75),b:sample(52)});
  assert.equal(filtered[0],styles[0]); assert.deepEqual(styles,original);
});
test("网页肤色分类参与分页键，不触发选妆或撤销确认；清除恢复全部",async()=>{
  const source=await readFile(new URL("../app/beauty-lab.tsx",import.meta.url),"utf8");
  assert.match(source,/catalogPageKey = JSON\.stringify\(\[[^\n]*catalogComplexion/);
  assert.match(source,/aria-label="参考照片肤色深浅分类"[^\n]*onChange=\{\(event\) => setCatalogComplexion/);
  assert.match(source,/浏览全部 \{MAKEUP_STYLES.length\} 款/);
  assert.match(source,/setCatalogSort\("recommended"\); setCatalogComplexion\("all"\)/);
  assert.match(source,/referenceDepthLabel\(match.id\)/);
});
