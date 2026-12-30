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
 topics:[{id:'work',label:'Work permits',country:'thailand',domainGroup:'main',queries:['work permit Thailand'],match:'work.?permit'}],
 notices:{days:90,queries:[{topic:'work',query:'Myanmar workers Thailand',domainGroup:'main'}]}
};
const response=(results,status=200)=>new Response(JSON.stringify({results,costDollars:{total:0.007}}),{status});

test('notice topic match drops a health-only result from a school query',async()=>{
 const {refresh}=await import('../scripts/refresh-sources.mjs');
 const education={
  ...config,
  topics:[{id:'school',label:'School and learning for children',country:'thailand',domainGroup:'main',queries:['migrant children school'],match:'educat|school|learn|student'}],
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
 assert.ok(seen.every(b=>b.contents&&b.contents.highlights===true&&b.contents.text===true));
 assert.equal(result.sources[0].country,'thailand');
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
  topics:[{id:'thai-90-day-reporting',label:'90-day reporting',country:'thailand',domainGroup:'main',queries:['Thailand 90-day reporting'],match:'90|ninety|tm\\s?\\.?\\s?47|notification of.*(?:residence|address)|รายงานตัว|แจ้งที่พัก'}],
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
 assert.ok(report.topics>=70);
 assert.ok(report.plannedCalls>=180);
 assert.ok(report.plannedCalls<=report.maxCalls);
 assert.equal(report.maxCalls,214);
 assert.equal(report.dailySpendLimit,18);
 assert.equal(report.cumulativeSpendLimit,2450);
});

test('weather and hospital topics have notice searches within the call cap',async()=>{
 const {buildJobs}=await import('../scripts/refresh-sources.mjs');
 const full=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/exa/topics.json'),'utf8'));
 const jobs=buildJobs(full,now);
 assert.ok(jobs.some(j=>j.kind==='notice'&&j.topic==='thai-weather-disaster'));
 assert.ok(jobs.some(j=>j.kind==='notice'&&j.topic==='myanmar-hospitals'));
 assert.ok(jobs.length<=full.search.maxCalls);
});

test('budget guard stops remaining searches after daily spend exceeds $18',async()=>{
 const {refresh}=await import('../scripts/refresh-sources.mjs');
 const tight={...config,search:{...config.search,concurrency:1,maxCalls:10}};
 const result=await refresh(tight,{
  now,
  apiKey:'test-key',
  wait:async()=>{},
  spendLedger:{version:1,cumulative:17.5,days:{'2026-12-30':17.5}},
  spendLimits:{dailyLimit:18,cumulativeLimit:2450},
  fetch:async()=>new Response(JSON.stringify({
   results:[{title:'Myanmar workers work permit notice',url:'https://www.mol.go.th/a',publishedDate:'2026-12-20T00:00:00Z',highlights:['work permit announcement'],text:'Work permit guidance for Myanmar workers in Thailand.'}],
   costDollars:{total:0.6}
  }),{status:200})
 });
 assert.equal(result.stats.stoppedReason,'daily-spend-limit');
 assert.ok(result.stats.calls<2);
 assert.equal(result.incomplete,true);
 assert.equal(result.sources.length,0);
});

test('budget guard reserves estimated cost before concurrent searches',async()=>{
 const {refresh}=await import('../scripts/refresh-sources.mjs');
 let inflight=0;
 let maxInflight=0;
 let calls=0;
 const wide={
  ...config,
  search:{...config.search,concurrency:4,maxCalls:10,retries:0,costEstimatePerCall:0.007},
  topics:[{id:'work',label:'Work permits',country:'thailand',domainGroup:'main',queries:['q1','q2','q3','q4'],match:'work.?permit'}],
  notices:{days:90,queries:[]}
 };
 const result=await refresh(wide,{
  now,
  apiKey:'test-key',
  wait:async()=>{},
  spendLedger:{version:1,cumulative:17.99,days:{'2026-12-30':17.99}},
  spendLimits:{dailyLimit:18,cumulativeLimit:2450},
  fetch:async()=>{
   calls++;
   inflight++;
   maxInflight=Math.max(maxInflight,inflight);
   await new Promise(resolve=>setTimeout(resolve,30));
   inflight--;
   return new Response(JSON.stringify({
    results:[{title:'Myanmar workers work permit notice',url:'https://www.mol.go.th/a',publishedDate:'2026-12-20T00:00:00Z',highlights:['work permit announcement']}],
    costDollars:{total:0.007}
   }),{status:200});
  }
 });
 assert.equal(result.stats.stoppedReason,'daily-spend-limit');
 assert.equal(calls,1);
 assert.equal(maxInflight,1);
 assert.equal(result.incomplete,true);
});

test('failed refresh still records billed spend on the thrown error',async()=>{
 const {refresh,persistSpend}=await import('../scripts/refresh-sources.mjs');
 let n=0;
 await assert.rejects(async()=>{
  try{
   await refresh({...config,search:{...config.search,concurrency:1,retries:0}},{
    now,apiKey:'test-key',wait:async()=>{},
    fetch:async()=>{
     n++;
     if(n===1)return response([{title:'Myanmar workers work permit notice',url:'https://www.mol.go.th/a',publishedDate:'2026-12-20T00:00:00Z'}]);
     return new Response('fail',{status:500});
    }
   });
  }catch(error){
   assert.ok(error.stats.costDollars>0);
   assert.ok(error.stats.calls>=1);
   const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lift-spend-'));
   const spendPath=path.join(dir,'exa-spend.json');
   persistSpend(spendPath,{version:1,cumulative:0,days:{}},{dailyLimit:18,cumulativeLimit:2450},error.stats,now);
   const written=JSON.parse(fs.readFileSync(spendPath,'utf8'));
   assert.ok(written.cumulative>0);
   assert.equal(written.days['2026-12-30'],written.cumulative);
   throw error;
  }
 });
});

test('general Myanmar disaster notices do not need migration keywords',async()=>{
 const {refresh}=await import('../scripts/refresh-sources.mjs');
 const disaster={
  ...config,
  officialDomains:{'moi.gov.mm':'Myanmar Ministry of Information'},
  domainGroups:{main:['moi.gov.mm']},
  topics:[{id:'myanmar-disaster-alerts',label:'Disaster alerts',country:'myanmar',noticeAudience:'general',domainGroup:'main',queries:['Myanmar disaster'],match:'disaster|emergency|flood|cyclone'}],
  notices:{days:90,queries:[{topic:'myanmar-disaster-alerts',query:'Myanmar disaster emergency official announcement',domainGroup:'main'}]}
 };
 const result=await refresh(disaster,{now,apiKey:'test-key',wait:async()=>{},fetch:async()=>response([
  {title:'Cyclone warning for coastal regions of Myanmar',url:'https://www.moi.gov.mm/cyclone',publishedDate:'2026-12-20T00:00:00Z',highlights:['Official emergency warning for coastal townships']}
 ])});
 assert.equal(result.notices.length,1);
 assert.equal(result.notices[0].topic,'myanmar-disaster-alerts');
});

test('general notices keep local official alerts without naming the country',async()=>{
 const {refresh}=await import('../scripts/refresh-sources.mjs');
 const weather={
  ...config,
  officialDomains:{'tmd.go.th':'Thailand Meteorological Department','moi.gov.mm':'Myanmar Ministry of Information'},
  domainGroups:{main:['tmd.go.th','moi.gov.mm']},
  topics:[
   {id:'thai-weather-disaster',label:'Weather',country:'thailand',noticeAudience:'general',domainGroup:'main',queries:['Thailand storm'],match:'disaster|flood|storm|earthquake|warning|เตือนภัย|พายุ|น้ำท่วม|ฝนตกหนัก|แผ่นดินไหว|สึนามิ|ดินถล่ม'},
   {id:'myanmar-hospitals',label:'Hospitals',country:'myanmar',noticeAudience:'general',domainGroup:'main',queries:['Myanmar hospital'],match:'hospital|clinic|health|mohs|ဆေး'}
  ],
  notices:{days:90,queries:[
   {topic:'thai-weather-disaster',query:'Thailand disaster flood storm official warning announcement',domainGroup:'main'},
   {topic:'myanmar-hospitals',query:'Myanmar hospital clinic health services official announcement',domainGroup:'main'}
  ]}
 };
 const result=await refresh(weather,{now,apiKey:'test-key',wait:async()=>{},fetch:async(_url,init)=>{
  const body=JSON.parse(init.body);
  if(body.query.includes('hospital'))return response([
   {title:'Outpatient services at Mandalay General Hospital',url:'https://www.moi.gov.mm/hospital',publishedDate:'2026-12-20T00:00:00Z',highlights:['Hospital announcement of clinic hours']}
  ]);
  if(body.query.includes('พายุ')||body.query.includes('storm')||body.query.includes('flood'))return response([
   {title:'Flash flood warning for Songkhla and Nakhon Si Thammarat',url:'https://www.tmd.go.th/flood',publishedDate:'2026-12-20T00:00:00Z',highlights:['Official warning for coastal districts']},
   {title:'ประกาศกรมอุตุนิยมวิทยา เรื่อง พายุฤดูร้อนบริเวณประเทศไทยตอนบน',url:'https://www.tmd.go.th/storm',publishedDate:'2026-12-21T00:00:00Z',highlights:['ประกาศกรมอุตุนิยมวิทยา พายุฤดูร้อน']},
   {title:'ประกาศกรมอุตุนิยมวิทยา เรื่อง การเริ่มต้นฤดูหนาวของประเทศไทย',url:'https://www.tmd.go.th/winter',publishedDate:'2026-12-22T00:00:00Z',highlights:['ประกาศกรมอุตุนิยมวิทยา ฤดูหนาว']},
   {title:'ประกาศกรมอุตุนิยมวิทยา เรื่อง แผ่นดินไหวบริเวณจังหวัดเชียงราย',url:'https://www.tmd.go.th/quake',publishedDate:'2026-12-23T00:00:00Z',highlights:['แผ่นดินไหว เชียงราย ประกาศ']}
  ]);
  return response([]);
 }});
 const notices=result.notices.map(n=>n.url).sort();
 assert.ok(notices.includes('https://www.tmd.go.th/flood'));
 assert.ok(notices.includes('https://www.tmd.go.th/storm'));
 assert.ok(notices.includes('https://www.tmd.go.th/quake'));
 assert.ok(notices.includes('https://www.moi.gov.mm/hospital'));
 assert.ok(!notices.includes('https://www.tmd.go.th/winter'));
 assert.ok(result.dropped.some(d=>d.url==='https://www.tmd.go.th/winter'&&d.reason==='notice-topic-mismatch'));
});

test('NGO publishers are tagged ngo and excerpts come from highlights or text',async()=>{
 const {refresh}=await import('../scripts/refresh-sources.mjs');
 const ngo={
  ...config,
  officialDomains:{'mol.go.th':'Thailand Ministry of Labour','help.example':{name:'Help Foundation',kind:'ngo'}},
  domainGroups:{main:['mol.go.th','help.example']}
 };
 const result=await refresh(ngo,{now,apiKey:'test-key',wait:async()=>{},fetch:async()=>response([
  {title:'Myanmar workers work permit help',url:'https://help.example/guide',publishedDate:'2026-11-01T00:00:00Z',highlights:['Work permit steps for Myanmar workers in Thailand'],text:'Longer page text'}
 ])});
 assert.equal(result.sources[0].kind,'ngo');
 assert.match(result.sources[0].excerpt,/Work permit steps/);
});
