const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const sources=require('../dist/official-sources.js');
const topics=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/exa/topics.json'),'utf8'));
const committedSources=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/data/official-sources.json'),'utf8'));
const committedNotices=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/data/notices-baseline.json'),'utf8'));
const now=new Date('2026-12-30T10:00:00Z');

test('frontend allowlist matches topics.json and rejects lookalikes',()=>{
 assert.deepEqual(Object.keys(sources.officialDomains).sort(),Object.keys(topics.officialDomains).sort());
 assert.deepEqual(sources.topics.map(t=>t.id),topics.topics.map(t=>t.id));
 assert.ok(sources.topics.length>=70);
 assert.equal(sources.officialDomain('https://www.mol.go.th/x',sources.officialDomains),'mol.go.th');
 assert.equal(sources.officialDomain('https://evilmol.go.th/x',sources.officialDomains),null);
 assert.equal(sources.officialDomain('https://mol.go.th.evil.example/x',sources.officialDomains),null);
 assert.equal(sources.allowedHttpsUrl('http://www.mol.go.th/x'),null);
 assert.equal(sources.allowedHttpsUrl('javascript:alert(1)'),null);
 assert.ok(sources.destinations.some(d=>d.id==='malaysia'));
 assert.ok(sources.destinations.some(d=>d.id==='gulf'&&d.countries.includes('qatar')));
 assert.equal(sources.officialDomains['mapfoundationcm.org'].kind,'ngo');
});

test('renders HTTPS allowlisted sources and notices, never the retrieval date',()=>{
 const records=[
  {topic:'thai-healthcare',title:'Hospital guidance',url:'https://www.moph.go.th/a',domain:'www.moph.go.th',publishedDate:'2026-12-01T00:00:00Z',fetchedAt:'2026-12-30T00:00:00Z'},
  {topic:'thai-healthcare',title:'<script>alert(1)</script>',url:'https://www.moph.go.th/b',publishedDate:null},
  {topic:'thai-healthcare',title:'Lookalike',url:'https://moph.go.th.evil.example/a',publishedDate:'2026-12-01T00:00:00Z'},
  {topic:'thai-healthcare',title:'Insecure',url:'http://www.moph.go.th/c',publishedDate:'2026-12-01T00:00:00Z'}
 ];
 const html=sources.renderGuide('healthcare',records);
 assert.match(html,/Hospital guidance/);
 assert.match(html,/1 December 2026/);
 assert.doesNotMatch(html,/2026-12-30/);
 assert.match(html,/Date not listed/);
 assert.match(html,/rel="noopener noreferrer"/);
 assert.match(html,/target="_blank"/);
 assert.match(html,/&lt;script&gt;/);
 assert.doesNotMatch(html,/moph\.go\.th\.evil/);
 assert.doesNotMatch(html,/http:\/\/www\.moph/);
 const notices=sources.renderNotices([
  {topic:'thai-healthcare',title:'Recent health notice',url:'https://www.moph.go.th/n',publishedDate:'2026-12-20T00:00:00Z'},
  {topic:'thai-healthcare',title:'Old health notice',url:'https://www.moph.go.th/old',publishedDate:'2026-01-01T00:00:00Z'}
 ],'',now);
 assert.match(notices,/Recent health notice/);
 assert.doesNotMatch(notices,/Old health notice/);
});

test('notice topic filter and empty states stay local',()=>{
 const empty=sources.renderNotices([],'',now);
 assert.match(empty,/No recent official notices in this list/);
 const filtered=sources.filterNotices([
  {topic:'thai-healthcare',title:'Health notice',url:'https://www.moph.go.th/n',publishedDate:'2026-12-20T00:00:00Z'},
  {topic:'thai-work-permit',title:'Work notice',url:'https://www.mol.go.th/n',publishedDate:'2026-12-20T00:00:00Z'}
 ],'thai-healthcare',now);
 assert.equal(filtered.length,1);
 assert.equal(filtered[0].topic,'thai-healthcare');
 const preview=sources.renderNotices([
  {topic:'thai-healthcare',title:'Health notice',url:'https://www.moph.go.th/n',publishedDate:'2026-12-20T00:00:00Z'},
  {topic:'thai-work-permit',title:'Work notice',url:'https://www.mol.go.th/n',publishedDate:'2026-12-20T00:00:00Z'}
 ],'thai-work-permit',now);
 assert.match(preview,/Work notice/);
 assert.doesNotMatch(preview,/Health notice/);
 const failed=sources.renderUnavailable();
 assert.match(failed,/Official sources could not be loaded/);
 assert.match(failed,/The rest of Lift still works/);
 const ui=fs.readFileSync(path.join(__dirname,'../dist/official-sources-ui.js'),'utf8');
 assert.match(ui,/renderNotices\(officialNoticesData,officialNoticeTopic,undefined,officialDestination\)/);
});

test('committed JSON is HTTPS allowlisted and the browser never calls Exa',()=>{
 for(const record of [...committedSources,...committedNotices]){
  assert.ok(sources.allowedHttpsUrl(record.url),record.url);
  assert.equal(typeof record.topic,'string');
  assert.ok(record.topic);
  assert.equal(typeof record.title,'string');
  assert.ok(record.title.trim());
 }
 assert.ok(committedSources.some(s=>s.topic==='thai-healthcare'));
 assert.ok(committedSources.some(s=>s.topic==='myanmar-overseas-employment'));
 assert.ok(committedSources.some(s=>s.topic==='thai-housing'));
 assert.ok(Array.isArray(committedNotices));
 assert.ok(committedNotices.length>=1);
 for(const notice of committedNotices){
  assert.ok(Number.isFinite(Date.parse(notice.publishedDate)),notice.url);
  assert.notEqual(notice.topic==='thai-child-education'&&/border health/i.test(notice.title),true);
 }
 const frontend=fs.readFileSync(path.join(__dirname,'../dist/official-sources.js'),'utf8')+fs.readFileSync(path.join(__dirname,'../dist/official-sources-ui.js'),'utf8');
 assert.equal(frontend.includes('api.exa.ai'),false);
 assert.equal(frontend.includes('EXA_API_KEY'),false);
 assert.match(fs.readFileSync(path.join(__dirname,'../dist/official-sources-ui.js'),'utf8'),/\.\/data\/official-sources\.json/);
});

test('user-facing official copy avoids restricted words',()=>{
 const banned=/\b(?:safe|legal|verified|scam)\b/i;
 for(const value of Object.values(sources.copy))assert.doesNotMatch(value,banned);
 assert.equal(sources.formatPublishedDate(null),'Date not listed');
 assert.equal(sources.formatPublishedDate('not-a-date'),'Date not listed');
});

test('live sunrise branding stays in the app shell with official-sources scripts',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
 assert.match(html,/src="\.\/lift-sunrise\.js"/);
 assert.match(html,/src="\.\/lift-sunrise-lettering\.png"/);
 assert.match(html,/class="lift-sunrise"/);
 assert.match(html,/src="\.\/official-sources\.js"/);
 assert.match(html,/src="\.\/official-sources-ui\.js"/);
 assert.ok(fs.existsSync(path.join(__dirname,'../dist/lift-sunrise.js')));
 assert.ok(fs.existsSync(path.join(__dirname,'../dist/lift-sunrise-lettering.png')));
});

test('topic labels stay English and the Myanmar-side note is not shown on the full catalogue',()=>{
 const all=sources.renderCatalog([],'','');
 assert.match(all,/data-user-content>Work permits and e-WorkPermit/);
 assert.match(all,/id="official-topic-filter" data-user-content/);
 assert.match(all,/id="official-destination-filter"/);
 assert.doesNotMatch(all,/Information for people preparing in Myanmar/);
 const leaving=sources.renderCatalog([],'','leaving');
 assert.match(leaving,/Information for people preparing in Myanmar/);
 assert.match(leaving,/Overseas worker identification cards/);
 assert.match(leaving,/value="guide:leaving" selected/);
 assert.match(leaving,/<option value="">All topics<\/option>/);
 assert.doesNotMatch(leaving,/<option value="" selected>/);
 const malaysia=sources.renderCatalog([],'','','malaysia');
 assert.match(malaysia,/Work permits in Malaysia/);
 assert.doesNotMatch(malaysia,/Work permits and e-WorkPermit/);
 assert.match(malaysia,/value="malaysia" selected/);
 const thailand=sources.renderCatalog([],'','','thailand');
 assert.match(thailand,/ILO and IOM migration guidance/);
 const myanmar=sources.renderCatalog([],'','','myanmar');
 assert.match(myanmar,/ILO and IOM migration guidance/);
 const ilo=sources.filterSources([{topic:'ilo-iom-migration-guidance',title:'IOM guide for workers',url:'https://www.iom.int/guide',publishedDate:'2026-12-01T00:00:00Z'}],'','thailand');
 assert.equal(ilo.length,1);
 const healthJapanGuide=sources.renderCatalog([],'','healthcare','japan','guide');
 assert.match(healthJapanGuide,/Health and support in Myanmar/);
 assert.doesNotMatch(healthJapanGuide,/value="japan" selected/);
 assert.match(healthJapanGuide,/data-official-topic="thai-healthcare"/);
 assert.doesNotMatch(healthJapanGuide,/data-official-topic="jp-ssw"/);
 const healthJapanDest=sources.renderCatalog([],'','healthcare','japan','destination');
 assert.match(healthJapanDest,/value="japan" selected/);
 assert.match(healthJapanDest,/Specified Skilled Worker in Japan/);
 assert.match(healthJapanDest,/data-official-topic="jp-ssw"/);
 assert.doesNotMatch(healthJapanDest,/data-official-topic="thai-healthcare"/);
 const ui=fs.readFileSync(path.join(__dirname,'../dist/official-sources-ui.js'),'utf8');
 assert.match(ui,/closest\('a\[data-official-guide\]'\)/);
 assert.match(ui,/officialPrefer='destination'/);
 const ngo=sources.renderItems([{topic:'ngo-support-thailand',title:'Migrant worker help',url:'https://mapfoundationcm.org/a',domain:'mapfoundationcm.org',publishedDate:'2026-12-01T00:00:00Z',kind:'ngo',excerpt:'Help for Myanmar workers in Thailand.'}],'More');
 assert.match(ngo,/NGO · /);
 assert.match(ngo,/Help for Myanmar workers in Thailand/);
});
