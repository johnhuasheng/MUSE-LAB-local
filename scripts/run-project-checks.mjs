import { spawnSync } from "node:child_process";
import { readdir, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const batch=process.argv[2];
if(!batch || !/^[a-z][a-z0-9-]+$/.test(batch)) throw new Error("Specify a safe asset batch directory");
const root=fileURLToPath(new URL("../",import.meta.url));
const out=new URL(`../assets/${batch}/qa/`,import.meta.url);await mkdir(out,{recursive:true});
const tests=(await readdir(new URL("../tests/",import.meta.url))).filter(name=>name.endsWith(".mjs")).map(name=>`tests/${name}`);
const report={startedAt:new Date().toISOString(),results:[]};
for(const [id,args] of [["unit",["--experimental-strip-types","--test",...tests]],["types",["node_modules/typescript/bin/tsc","--noEmit"]],["lint",["node_modules/eslint/bin/eslint.js",".","--ignore-pattern","dist","--ignore-pattern",".next"]],["build",["scripts/run-framework.mjs","build"]]]) {
  const result=spawnSync(process.execPath,args,{cwd:root,encoding:"utf8",maxBuffer:20*1024*1024,windowsHide:true});
  const output=(result.stdout||"")+(result.stderr||"");await writeFile(new URL(`${id}.log`,out),output);
  report.results.push({id,exitCode:result.status,error:result.error?.message,...(id==="unit"?{tests:output.match(/(?:#|ℹ) tests (\d+)/)?.[1],passed:output.match(/(?:#|ℹ) pass (\d+)/)?.[1],failed:output.match(/(?:#|ℹ) fail (\d+)/)?.[1]}:{})});
  console.log(JSON.stringify(report.results.at(-1)));
}
report.finishedAt=new Date().toISOString();await writeFile(new URL("checks.json",out),JSON.stringify(report,null,2));
if(report.results.some(r=>r.exitCode!==0)) process.exitCode=1;
