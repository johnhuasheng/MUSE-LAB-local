import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { CREATOR_REFERENCES, CREATOR_TOPICS, filterCreatorReferences, creatorEvidenceLabel } from '../lib/creator-references.ts';
import { TUTORIAL_COMPARISONS, tutorialComparisonFor } from '../lib/tutorial-comparisons.ts';

test('十一条教程都有独立本地前后图，精确绑定原帖，不能借另一条作品的图', () => {
  assert.equal(Object.keys(TUTORIAL_COMPARISONS).length, 11);
  for (const reference of CREATOR_REFERENCES) {
    const comparison = tutorialComparisonFor(reference);
    assert.ok(comparison);
    assert.equal(comparison.referenceId, reference.id);
    assert.equal(comparison.referenceUrl, reference.url);
    assert.equal(comparison.origin, 'ai-illustration');
    assert.equal(comparison.src, `/tutorial-comparisons/${reference.id}.webp`);
    assert.equal(tutorialComparisonFor({ ...reference, url: `${reference.url}?other-post` }), null);
    assert.equal(tutorialComparisonFor({ ...reference, id: 'missing-comparison' }), null);
  }
});

test('十一张网页图可完整解码且文件哈希独立，保留同一3:2比例，不裁剪前后面板', async () => {
  const hashes = new Set();
  for (const comparison of Object.values(TUTORIAL_COMPARISONS)) {
    const bytes = await readFile(new URL(`../public${comparison.src}`, import.meta.url));
    const { info } = await sharp(bytes).raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, 1200);
    assert.equal(info.height, 800);
    assert.ok(bytes.length > 20_000 && bytes.length < 400_000);
    hashes.add(createHash('sha256').update(bytes).digest('hex'));
  }
  assert.equal(hashes.size, 11);
});

test('实际完整提示与原始PNG保留，十三次生成含两次修正只选十一张，不把版本充数量', async () => {
  const manifest = JSON.parse(await readFile(new URL('../assets/tutorial-comparison-expansion/prompts.json', import.meta.url), 'utf8'));
  assert.equal(manifest.length, 13);
  const selected = manifest.filter(item => item.selected);
  assert.equal(selected.length, 11);
  assert.equal(new Set(selected.map(item => item.id)).size, 11);
  for (const spec of manifest) {
    assert.ok(spec.fictionalAdults && spec.prompt.length > 300);
    assert.match(spec.method, /built-in image_gen/);
    const bytes = await readFile(new URL(`../assets/tutorial-comparison-expansion/originals/${spec.file}`, import.meta.url));
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.format, 'png');
    assert.equal(metadata.width, 1536);
    assert.equal(metadata.height, 1024);
  }
  for (const id of ['natural-brows-yuyuyu', 'round-cheeks-oook']) assert.equal(selected.find(item => item.id === id).file, `${id}-v2.png`);
});

test('每条有独立的工具、至少五步练习、检查与限制，未读全文的来源仍没有伪造博主步骤', () => {
  for (const reference of CREATOR_REFERENCES) {
    const comparison = tutorialComparisonFor(reference);
    assert.ok(comparison.before !== comparison.after && comparison.focus.length > 10);
    assert.ok(comparison.tools.length >= 3);
    assert.ok(comparison.practiceSteps.length >= 5);
    assert.ok(comparison.practiceSteps.every(step => step.length >= 25));
    assert.ok(comparison.checkpoint.length > 20 && comparison.caution.length > 20);
    if (reference.evidence === 'metadata' || reference.evidence === 'public-excerpt') assert.deepEqual(reference.steps, []);
  }
  assert.equal(new Set(Object.values(TUTORIAL_COMPARISONS).map(item => item.practiceSteps.join(''))).size, 11);
});

test('新增眼妆、唇妆和三款发型精确筛选，跨主题或跨平台不混入', () => {
  assert.ok(CREATOR_TOPICS.some(item => item.id === 'eyes') && CREATOR_TOPICS.some(item => item.id === 'lips'));
  assert.deepEqual(filterCreatorReferences('奶咖', 'eyes', '抖音').map(item => item.id), ['oat-earth-eyes']);
  assert.equal(filterCreatorReferences('', 'lips', 'all').length, 2);
  assert.equal(filterCreatorReferences('', 'hair', 'all').length, 3);
  assert.deepEqual(filterCreatorReferences('八字刘海', 'eyes', 'all'), []);
  assert.deepEqual(filterCreatorReferences('渐变唇', 'lips', '微博'), []);
  assert.deepEqual(filterCreatorReferences('无对应教程', 'all', 'all'), []);
});

test('原有五条保留，六条新来源不同URL；智能文稿、作者配文、标题核对分别标识', () => {
  for (const id of ['daily-baby-lion', 'low-bun-xiaochen', 'natural-brows-yuyuyu', 'clustered-features-zeshu', 'round-cheeks-oook']) assert.ok(CREATOR_REFERENCES.some(item => item.id === id));
  assert.equal(new Set(CREATOR_REFERENCES.map(item => item.url)).size, 11);
  assert.match(creatorEvidenceLabel(CREATOR_REFERENCES.find(item => item.id === 'oat-earth-eyes')), /平台智能文稿.*未观看/);
  assert.match(creatorEvidenceLabel(CREATOR_REFERENCES.find(item => item.id === 'gradient-lip-manjianghong')), /作者公开配文.*未观看/);
  assert.match(creatorEvidenceLabel(CREATOR_REFERENCES.find(item => item.id === 'high-pony-nannan')), /标题与作者.*未观看/);
});

test('AI来源标识、放大原生对话框和图解步骤可访问，不伪称真实效果；原帖图片默认关闭', async () => {
  const source = await readFile(new URL('../components/creator-library.tsx', import.meta.url), 'utf8');
  assert.match(source, /AI 前后示意 · 非博主实拍/);
  assert.match(source, /非本人试妆结果/);
  assert.match(source, /<dialog ref=\{dialog\}/);
  assert.match(source, /showModal\(\)/);
  assert.match(source, /aria-label="关闭前后示意图"/);
  assert.match(source, /const \[showCovers, setShowCovers\] = useState\(false\)/);
  assert.match(source, /本站图解练习/);
  assert.match(source, /来源公开配文提炼/);
  assert.match(source, /来源智能文稿提炼/);
  assert.match(source, /仅演示技法，不证明实际效果/);
});

test('默认六条分批显示，三类筛选重置分页，完整构图与对话框键盘焦点样式保留', async () => {
  const source = await readFile(new URL('../components/creator-library.tsx', import.meta.url), 'utf8');
  assert.match(source, /useState\(6\)/);
  assert.match(source, /\.slice\(0, pageSize\)/);
  assert.match(source, /查看更多教程/);
  for (const setter of ['setQuery(event.target.value)', 'setTopic(item.id)', 'setPlatform(event.target.value)']) assert.ok(source.includes(`${setter}; setPageSize(6);`));
  const css = await readFile(new URL('../app/workspace-redesign.css', import.meta.url), 'utf8');
  assert.match(css, /\.creator-comparison img \{[^}]*object-fit: contain/);
  assert.match(css, /\.creator-comparison-zoom:focus-visible/);
  assert.match(css, /\.creator-comparison-dialog::backdrop/);
});
