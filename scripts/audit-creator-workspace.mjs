import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { MAKEUP_STYLES } from '../lib/makeup-catalog.ts';
import { REFERENCE_DEPTH_REVIEWS } from '../lib/reference-depth-reviews.ts';
import { referenceDepth, catalogComplexionCounts } from '../lib/catalog-complexion.ts';
import { groupCatalogFamilies } from '../lib/catalog-families.ts';
import { CREATOR_REFERENCES } from '../lib/creator-references.ts';
const out = new URL('../assets/creator-workspace-redesign/qa/', import.meta.url);
const samples = JSON.parse(await readFile(new URL('../lib/reference-complexions.json', import.meta.url),'utf8'));
const assets = [];
for (const style of MAKEUP_STYLES) {
  const data = await readFile(new URL(`../public${style.image}`, import.meta.url));
  const metadata = await sharp(data).metadata();
  assets.push({ id:style.id, width:metadata.width, height:metadata.height,
    sha256:createHash('sha256').update(data).digest('hex'), depth:referenceDepth(style.id),
    reviewed:Object.hasOwn(REFERENCE_DEPTH_REVIEWS,style.id), originalPixelSample:samples[style.id] });
}
const page = await fetch('http://localhost:5173/');
const html = await page.text();
const css = await fetch('http://localhost:5173/app/globals.css');
const cssText = await css.text();
const report = { checkedAt:new Date().toISOString(), localUrl:'http://localhost:5173/',
  total:assets.length, uniqueHashes:new Set(assets.map(item=>item.sha256)).size,
  reviews:Object.keys(REFERENCE_DEPTH_REVIEWS).length, depthCounts:catalogComplexionCounts(MAKEUP_STYLES),
  browsingGroups:groupCatalogFamilies(MAKEUP_STYLES).length, creatorSources:CREATOR_REFERENCES.length,
  sourcesWithPublicTextSteps:CREATOR_REFERENCES.filter(item=>item.steps.length).length,
  referencesWereGenerated:false, creatorMediaDownloaded:false, externalUserPhotosSent:false,
  http:{pageStatus:page.status,cssStatus:css.status,hasAllCreatorSourceUrls:CREATOR_REFERENCES.every(item=>html.includes(item.url)),
    servesAccent:cssText.includes('#7144c7'),servesHiddenWorkspaceRule:cssText.includes('[hidden]')},
  browserAcceptance:'pending; HTTP/module checks and Node tests are not UI acceptance', assets };
await writeFile(new URL('catalog-audit.json',out),JSON.stringify(report,null,2));
const summary = Object.fromEntries(Object.entries(report).filter(([key]) => key !== 'assets'));
console.log(JSON.stringify(summary));
