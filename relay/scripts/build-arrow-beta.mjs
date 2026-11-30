import {execFileSync} from 'node:child_process';
import {cpSync,existsSync,mkdirSync,readFileSync,writeFileSync,rmSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {reviseShellReferences,revisePlannerReferences} from './shell-revision.mjs';
import {patchAtlasReveal} from './arrow-radial-atlas.mjs';

const relay=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const work=path.join(relay,'.arrow-beta-build');
const output=path.join(relay,'out');
const base='/Resonant-Relay/arrow';
const manifest=JSON.parse(readFileSync(path.join(relay,'scripts/arrow-beta-centers.json'),'utf8'));
const run=(command,args,cwd,env={})=>execFileSync(command,args,{cwd,env:{...process.env,...env},stdio:'inherit'});
if(process.env.NEXT_PUBLIC_RELAY_DEPLOY_TARGET!=='github-pages')throw new Error('ARROW beta packaging must use the GitHub Pages beta target.');
const shellRevision=createHash('sha256').update(readFileSync(path.join(relay,'public/arrow-shell.js'))).update(readFileSync(path.join(relay,'public/arrow-shell.css'))).update(JSON.stringify(manifest)).update(readFileSync(fileURLToPath(import.meta.url))).digest('hex').slice(0,12);
run('npm',['run','build'],relay,{NEXT_PUBLIC_ARROW_SHELL_REVISION:shellRevision});
rmSync(work,{recursive:true,force:true});mkdirSync(work,{recursive:true});
function source(repo){
  if(process.env.ARROW_BETA_LOCAL_ROOT)return path.join(process.env.ARROW_BETA_LOCAL_ROOT,repo);
  const dir=path.join(work,repo);run('git',['init',dir],relay);run('git',['remote','add','origin','https://github.com/Link9060/'+repo+'.git'],dir);
  run('git',['fetch','--depth=1','origin',manifest[repo]],dir);run('git',['checkout','--detach','FETCH_HEAD'],dir);return dir;
}
function compile(repo,center,key){
  const dir=source(repo);if(!process.env.ARROW_BETA_LOCAL_ROOT)run('npm',existsSync(path.join(dir,'package-lock.json'))?['ci']:['install','--no-audit','--no-fund'],dir);
  const layout=path.join(dir,'src/app/layout.tsx');
  if(existsSync(layout))writeFileSync(layout,reviseShellReferences(readFileSync(layout,'utf8'),shellRevision));
  run('npm',['run','build'],dir,{[key]:base+'/'+center,NEXT_PUBLIC_ARROW_SHELL_BASE:base});
  cpSync(path.join(dir,'out'),path.join(output,'arrow',center),{recursive:true});return dir;
}
const orbit=compile('Resonant-Orbit','orbit','NEXT_PUBLIC_ORBIT_BASE_PATH');
run(process.execPath,['--test','tests/arrow-shell.test.cjs','tests/entertainment.test.cjs','tests/auth-gate.test.cjs','tests/orbit-refinement.test.cjs','tests/orbit-adapt.test.cjs','tests/orbit-widget-grid.test.cjs','tests/adapt-native.test.cjs','tests/module-routing.test.cjs'],orbit,{ARROW_SHELL_SOURCE:path.join(relay,'public/arrow-shell.js')});
const waypoint=compile('Resonant-Waypoint','waypoint','NEXT_PUBLIC_WAYPOINT_BASE_PATH');
run(process.execPath,['--test','tests/account-safety.test.cjs','tests/daily-plan.test.cjs'],waypoint);
run(process.execPath,['--test','tests/waypoint-workflow.test.cjs'],relay,{ARROW_WAYPOINT_SOURCE:waypoint});
const atlas=source('Resonant-Field');run(process.execPath,['--test','tests/account-safety.test.mjs'],atlas);cpSync(path.join(atlas,'apps/explorer'),path.join(output,'arrow','atlas'),{recursive:true});
const atlasOutput=path.join(output,'arrow','atlas','app.js');
writeFileSync(atlasOutput,patchAtlasReveal(readFileSync(atlasOutput,'utf8')));
const ravin=source('Project-R.A.V.I.N.-1.1');run(process.execPath,['--test','tests/arrow-account-safety.test.cjs'],ravin);run(process.execPath,['--test','tests/ravin-layout.test.cjs'],relay,{ARROW_RAVIN_SOURCE:ravin});run(process.execPath,['--test','tests/adapt-native-communication.test.cjs'],relay,{ARROW_RAVIN_SOURCE:ravin});cpSync(path.join(ravin,'ravin/public'),path.join(output,'arrow','ravin'),{recursive:true});
run(process.execPath,['--test','tests/arrow-design-parity.test.cjs'],relay,{
 ARROW_ORBIT_SOURCE:orbit,ARROW_WAYPOINT_SOURCE:waypoint,
 ARROW_ATLAS_SOURCE:atlas,ARROW_RAVIN_SOURCE:ravin,
});
const common=path.join(output,'arrow');
for(const name of ['arrow-shell.js','arrow-shell.css','arrow-quick-ravin.js','arrow-whats-new.js','arrow-release-log.json','arrow-radial.js','arrow-radial.css'])cpSync(path.join(relay,'public',name),path.join(common,name));
cpSync(path.join(relay,'public/arrow-beta-guard.js'),path.join(common,'arrow-beta-guard.js'));
cpSync(path.join(ravin,'ravin/src/nextMove.js'),path.join(common,'next-move.js'));
cpSync(path.join(ravin,'ravin/src/autoPlanner.js'),path.join(common,'autoPlanner.js'));
const plannerRevision=createHash('sha256').update(readFileSync(path.join(common,'autoPlanner.js'))).digest('hex').slice(0,12);
const nextFile=path.join(common,'next-move.js');
writeFileSync(nextFile,revisePlannerReferences(readFileSync(nextFile,'utf8'),plannerRevision,'unused'));
const nextRevision=createHash('sha256').update(readFileSync(nextFile)).digest('hex').slice(0,12);
for(const shell of [path.join(output,'arrow-shell.js'),path.join(common,'arrow-shell.js')])writeFileSync(shell,revisePlannerReferences(readFileSync(shell,'utf8'),plannerRevision,nextRevision));

function patchHtml(dir){for(const entry of readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())patchHtml(file);else if(entry.name.endsWith('.html')){
  let html=readFileSync(file,'utf8').replace(/(["'])\/arrow-shell\.(js|css)(\?[^"']*)?\1/g,(_m,quote,ext)=>quote+base+'/arrow-shell.'+ext+'?v=review-20261006'+quote);
  html=html.replace(/<script[^>]*src=["']\/arrow-auth-guard\.js[^"']*["'][^>]*><\/script>/g,'');
  html=html.replace(/<link[^>]*href=["']\/arrow-auth-guard\.js[^"']*["'][^>]*>/g,'');
  html=html.replace(/<head>/i,'<head><script src="'+base+'/arrow-beta-guard.js?v=review-20261006"></script><script defer src="'+base+'/arrow-whats-new.js"></script>');writeFileSync(file,html);
}}}
patchHtml(common);
// Relay root routes share the same update announcement as Orbit, Waypoint,
// Atlas and RAVIN. Do not inject an additional authentication guard.
function injectWhatsNew(dir) {
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,entry.name);
  if(entry.isDirectory())injectWhatsNew(file);
  else if(entry.name.endsWith('.html')){
   let html=readFileSync(file,'utf8');
   if(!html.includes('arrow-whats-new.js')) {
     html=html.replace(/<\/head>/i,'<script defer src="'+base+'/arrow-whats-new.js"></script></head>');
     writeFileSync(file,html);
   }
  }
 }
}
injectWhatsNew(output);
function injectRadial(dir){for(const entry of readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())injectRadial(file);else if(entry.name.endsWith('.html')){const html=readFileSync(file,'utf8');writeFileSync(file,html.replace(/<\/head>/i,'<link rel="stylesheet" href="'+base+'/arrow-radial.css"><script defer src="'+base+'/arrow-radial.js"></script></head>'));}}}
injectRadial(output);
const betaPrefix='/Resonant-Relay';
// Use content revisions so fresh markup cannot retain obsolete center stylesheets.
function versionHtml(dir){for(const entry of readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,entry.name);
  if(entry.isDirectory())versionHtml(file);
  else if(entry.name.endsWith('.html')){
    const route=path.relative(output,file).split(path.sep).join('/');
    const baseUrl='https://link9060.github.io'+betaPrefix+'/'+route;
    let html=readFileSync(file,'utf8');
    html=html.replace(/(<(?:script|link)\b[^>]*(?:src|href)=)(["'])([^"']+)\2/g,(match,start,quote,href)=>{
      const url=new URL(href,baseUrl);
      if(url.hostname!=='link9060.github.io'||!url.pathname.startsWith(betaPrefix+'/')||! /\.(?:js|css)$/.test(url.pathname))return match;
      const asset=path.join(output,decodeURIComponent(url.pathname.slice(betaPrefix.length)));
      if(!existsSync(asset))throw new Error('Missing versioned asset: '+url.pathname);
      // Next/Turbopack owns chunk identity and derives a shared suffix from its runtime URL.
      // Per-file query hashes strand runtime dependencies before React can hydrate.
      if(url.pathname.includes('/_next/'))return match;
      url.searchParams.set('v',createHash('sha256').update(readFileSync(asset)).digest('hex').slice(0,12));
      return start+quote+url.pathname+url.search+url.hash+quote;
    });
    writeFileSync(file,html);
  }
}}
versionHtml(output);
for(const dir of [output,path.join(common,'orbit'),path.join(common,'atlas'),path.join(common,'waypoint'),path.join(common,'ravin')]){
  const entry=path.join(dir,'index.html');
  if(!existsSync(entry))throw new Error('Missing radial review route: '+entry);
  const html=readFileSync(entry,'utf8');
  for(const asset of ['arrow-radial.js','arrow-radial.css'])if(!html.includes('/arrow/'+asset+'?v='))throw new Error('Missing versioned radial asset on '+entry+': '+asset);
}
writeFileSync(path.join(common,'version.json'),JSON.stringify({centers:manifest,shell:createHash('sha256').update(readFileSync(path.join(common,'arrow-shell.js'))).digest('hex').slice(0,12)},null,2));
writeFileSync(path.join(output,'.nojekyll'),'');
run(process.execPath,['scripts/validate-arrow-beta-assets.mjs'],relay);


