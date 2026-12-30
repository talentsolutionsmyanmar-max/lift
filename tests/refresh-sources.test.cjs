const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');

const now=new Date('2026-12-30T10:00:00Z');
const config={
 search:{numResults:10,maxPerTopic:10,maxNotices:10,concurrency:2,maxCalls:10,retries:1},
 officialDomains:{'mol.go.th':'Thailand Ministry of Labour','ilo.org':'International Labour Organization'},
 domainGroups:{main:['mol.go.th','ilo.org']},
 topics:[{id:'work',label:'Work permits',domainGroup:'main',queries:['work permit Thailand'],match:'work.?permit'}],
 notices:{days:90,queries:[{topic:'work',query:'Myanmar workers Thailand',domainGroup:'main'}]}
};
const response=(results,status=200)=>new Response(JSON.stringify({results,costDollars:{total:0.007}}),{status});

test('notice topic match drops a health-only result from a school query',async()=>{
 const {refresh}=await import('../scripts/refresh-sources.mjs');
 const education={
  ...config,
  topics:[{id:'school',label:'School and learning for children',domainGroup:'main',queries:['migrant children school'],match:'educat|school|learn|student'}],
  notices:{days:90,queries:[{topic:'school',query:'migrant children education',domainGroup:'main'}]}
 };
 const result=await refresh(education,{now,apiKey:'test-key',wait:async()=>{},fetch:async()=>response([
  {title:'Migrant workers health systems announcement',url:'https://www.ilo.org/health',publishedDate:'2026-12-20T00:00:00Z',highlights:['health systems partnership migrant workers announcement']},
  {title:'Migrant children school enrolment notice',url:'https://www.mol.go.th/school',publishedDate:'2026-12-21T00:00:00Z',highlights:['school enrolment for migrant children']}
 ])});
 assert.equal(result.notices.length,1);
 assert.equal(result.notices[0].url,'https://www.mol.go.th/school');
 assert.ok(result.dropped.some(d=>d.reason==='notice-topic-mismatch'));
});

test('filters unofficial lookalikes, duplicates, and notice dates',async()=>{
 const {refresh,officialDomain}=await import('../scripts/refresh-sources.mjs');
 const seen=[];
 const result=await refresh(config,{now,apiKey:'test-key',wait:async()=>{},fetch:async(url,init)=>{
  const b=JSON.parse(init.body);seen.push(b);
  assert.equal(url,'https://api.exa.ai/search');
  assert.equal(init.headers['x-api-key'],'test-key');
  return response([
   {title:'Myanmar workers work permit notice',url:'https://www.mol.go.th/a#x',publishedDate:'2026-12-20T00:00:00Z'},
   {title:'Myanmar workers work permit notice',url:'https://www.mol.go.th/a',publishedDate:'2026-12-20T00:00:00Z'},
   {title:'Myanmar workers work permit old notice',url:'https://ilo.org/old',publishedDate:'2025-01-01T00:00:00Z'},
   {title:'Myanmar workers work permit',url:'https://mol.go.th.evil.example/a',publishedDate:'2026-12-20T00:00:00Z'},
   {title:'Myanmar workers work permit',url:'https://evilmol.go.th/a',publishedDate:'2026-12-20T00:00:00Z'},
   {title:'Myanmar workers work permit',url:'javascript:alert(1)'},
   {title:'Myanmar workers work permit undated',url:'https://ilo.org/undated'}
  ]);
 }});
 assert.equal(result.sources.length,3);
 assert.equal(result.notices.length,1);
 assert.equal(result.notices[0].url,'https://www.mol.go.th/a');
 assert.equal(result.stats.calls,2);
 assert.ok(seen.every(b=>b.includeDomains.includes('mol.go.th')));
 assert.equal(seen.find(b=>b.startPublishedDate).startPublishedDate,'2026-10-01T10:00:00.000Z');
 assert.equal(officialDomain('https://evilmol.go.th/',config.officialDomains),null);
 assert.equal(officialDomain('https://mol.go.th.evil.example/',config.officialDomains),null);
 assert.equal(officialDomain('https://www.mol.go.th/path',config.officialDomains),'mol.go.th');
});

test('retries transient errors and fails on authentication errors',async()=>{
 const {refresh}=await import('../scripts/refresh-sources.mjs');
 let n=0;
 const ok=await refresh(config,{now,apiKey:'test-key',wait:async()=>{},fetch:async()=>response([],n++===0?429:200)});
 assert.equal(ok.stats.calls,3);
 await assert.rejects(refresh(config,{now,apiKey:'test-key',wait:async()=>{},fetch:async()=>response([],401)}),/HTTP 401/);
 await assert.rejects(refresh(config,{now,apiKey:''}),/EXA_API_KEY/);
});

test('empty or failed refresh preserves existing files',async()=>{
 const {refresh,writeOutputs}=await import('../scripts/refresh-sources.mjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lift-exa-'));
 try{
  const previous='[{"topic":"work","title":"Kept","url":"https://mol.go.th/kept"}]\n';
  fs.writeFileSync(path.join(dir,'official-sources.json'),previous);
  fs.writeFileSync(path.join(dir,'notices-baseline.json'),'[{"topic":"work"}]');
  assert.throws(()=>writeOutputs(dir,{sources:[],notices:[]},config),/existing files were kept/);
  assert.equal(fs.readFileSync(path.join(dir,'official-sources.json'),'utf8'),previous);
  await assert.rejects(refresh(config,{now,apiKey:'test-key',wait:async()=>{},fetch:async()=>{throw new Error('network');}}),/network error or timeout/);
  assert.equal(fs.readFileSync(path.join(dir,'official-sources.json'),'utf8'),previous);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('successful refresh writes sources and notices',async()=>{
 const {refresh,writeOutputs,hasMeaningfulChange}=await import('../scripts/refresh-sources.mjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lift-exa-'));
 try{
  const result=await refresh(config,{now,apiKey:'test-key',wait:async()=>{},fetch:async()=>response([
   {title:'Myanmar workers work permit guide',url:'https://www.mol.go.th/permit',publishedDate:'2026-11-01T00:00:00Z'},
   {title:'Myanmar workers work permit notice',url:'https://www.ilo.org/notice',publishedDate:'2026-12-20T00:00:00Z'}
  ])});
  assert.ok(result.sources.length>=1);
  assert.ok(result.notices.length>=1);
  writeOutputs(dir,result,config,true);
  const sources=JSON.parse(fs.readFileSync(path.join(dir,'official-sources.json'),'utf8'));
  const notices=JSON.parse(fs.readFileSync(path.join(dir,'notices-baseline.json'),'utf8'));
  assert.ok(sources.every(s=>s.url.startsWith('https://')));
  assert.equal(hasMeaningfulChange(sources,sources,notices,notices),false);
  assert.equal(hasMeaningfulChange(sources,[{...sources[0],title:'Other'},...sources.slice(1)],notices,notices),true);
  assert.equal(hasMeaningfulChange(sources,[{...sources[0],fetchedAt:'2099-01-01T00:00:00Z'},...sources.slice(1)],notices,notices),false);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('90-day reporting notices keep results that name the procedure without a form number',async()=>{
 const {refresh}=await import('../scripts/refresh-sources.mjs');
 const reporting={
  ...config,
  topics:[{id:'thai-90-day-reporting',label:'90-day reporting',domainGroup:'main',queries:['Thailand 90-day reporting'],match:'90|ninety|tm\\s?\\.?\\s?47|notification of.*(?:residence|address)|รายงานตัว|แจ้งที่พัก'}],
  notices:{days:90,queries:[{topic:'thai-90-day-reporting',query:'Thailand immigration changes 90-day reporting foreign residents',domainGroup:'main'}]}
 };
 const result=await refresh(reporting,{now,apiKey:'test-key',wait:async()=>{},fetch:async()=>response([
  {title:'Thailand Immigration Bureau announces new 90-day reporting rules for Myanmar nationals',url:'https://www.mol.go.th/90day',publishedDate:'2026-12-20T00:00:00Z',highlights:['90-day reporting for foreign residents announcement']}
 ])});
 assert.equal(result.notices.length,1);
 assert.equal(result.notices[0].topic,'thai-90-day-reporting');
});

test('dry-run plans calls without contacting Exa',async()=>{
 const {main}=await import('../scripts/refresh-sources.mjs');
 const lines=[];
 const original=console.log;
 console.log=value=>lines.push(value);
 try{
  await main(['--dry-run','--config',path.join(__dirname,'../data/exa/topics.json')]);
 }finally{console.log=original;}
 const report=JSON.parse(lines.join('\n'));
 assert.equal(report.topics,31);
 assert.equal(report.plannedCalls,167);
 assert.ok(report.plannedCalls<=report.maxCalls);
});
