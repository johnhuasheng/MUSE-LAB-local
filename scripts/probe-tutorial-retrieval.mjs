import { readFile,writeFile } from "node:fs/promises";
import { MAKEUP_STYLES } from "../lib/makeup-catalog.ts";
import { createTutorialSearchPlans } from "../lib/tutorial-plan.ts";
const batch=process.argv[2];
if(!batch || !/^[a-z][a-z0-9-]+$/.test(batch)) throw new Error("Specify an asset batch");
const manifest=JSON.parse(await readFile(new URL(`../assets/${batch}/prompts.json`,import.meta.url),"utf8"));
const origin=process.argv[3] || "http://localhost:5173";
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) throw new Error("Local server only");
const report={checkedAt:new Date().toISOString(),origin,photosSent:false,contentWatched:false,styles:[]};
await Promise.all(manifest.specs.map(async ({id})=>{
  const style=MAKEUP_STYLES.find(s=>s.id===id);if(!style) throw new Error("Unknown style");
  const plans=createTutorialSearchPlans(style,"round","","full","starter");
  try {
    const response=await fetch(origin+"/api/tutorial-videos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({queries:plans.map(p=>p.scopes[0].query),searchPlans:plans}),signal:AbortSignal.timeout(45000)});
    const result=await response.json();report.styles.push({id,status:response.status,available:result.available,message:result.message||result.error,scopes:result.scopeResults?.flat().map(s=>({id:s.id,videos:s.videos,retrieval:s.retrieval}))});
  } catch(error) { report.styles.push({id,error:String(error)}); }
}));
await writeFile(new URL(`../assets/${batch}/qa/live-retrieval-results.json`,import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify(report.styles.map(s=>({id:s.id,status:s.status,error:s.error,scopes:s.scopes?.map(t=>({id:t.id,count:t.videos?.length,retrieval:t.retrieval}))})),null,2));
if(report.styles.some(s=>s.status!==200)) process.exitCode=1;
