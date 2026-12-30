(function(root){
 'use strict';
 const DAY=86400000;
 const NOTICE_DAYS=90;
 const PREVIEW_COUNT=3;
 const AVOID=/\b(?:un)?safe(?:ty|ly|r|st)?\b|\b(?:il)?legal(?:ly|ity)?\b|\b(?:un)?verif(?:y|ied|ies|ying|ication|iable)\w*|\bscam\w*/i;
 const officialDomains={
'mol.go.th':"Thailand Ministry of Labour",
  'doe.go.th':"Thailand Department of Employment",
  'labour.go.th':"Thailand Department of Labour Protection and Welfare",
  'dsd.go.th':"Thailand Department of Skill Development",
  'immigration.go.th':"Thailand Immigration Bureau",
  'sso.go.th':"Thailand Social Security Office",
  'mfa.go.th':"Thailand Ministry of Foreign Affairs",
  'thaievisa.go.th':"Thailand e-Visa service",
  'moph.go.th':"Thailand Ministry of Public Health",
  'nhso.go.th':"Thailand National Health Security Office",
  'niems.go.th':"Thailand National Institute for Emergency Medicine",
  'm-society.go.th':"Thailand Ministry of Social Development and Human Security",
  'moe.go.th':"Thailand Ministry of Education",
  'dopa.go.th':"Thailand Department of Provincial Administration",
  'thaigov.go.th':"Royal Thai Government",
  'prd.go.th':"Thailand Government Public Relations Department",
  'thailand.go.th':"Thailand Government Portal",
  'ocpb.go.th':"Thailand Office of the Consumer Protection Board",
  'nbtc.go.th':"Thailand National Broadcasting and Telecommunications Commission",
  'mot.go.th':"Thailand Ministry of Transport",
  'dlt.go.th':"Thailand Department of Land Transport",
  'otp.go.th':"Thailand Office of Transport and Traffic Policy and Planning",
  'bangkok.go.th':"Bangkok Metropolitan Administration",
  'nha.go.th':"Thailand National Housing Authority",
  'acfs.go.th':"Thailand National Bureau of Agricultural Commodity and Food Standards",
  'dol.go.th':"Thailand Department of Lands",
  'bot.or.th':"Bank of Thailand",
  'mofa.gov.mm':"Myanmar Ministry of Foreign Affairs",
  'mol.gov.mm':"Myanmar Ministry of Labour",
  'passport.gov.mm':"Myanmar Passport Issuing Office",
  'cbm.gov.mm':"Central Bank of Myanmar",
  'moi.gov.mm':"Myanmar Ministry of Information",
  'myanmar.gov.mm':"Myanmar Government Portal",
  'presoffministry.gov.mm':"Myanmar Ministries of the President's Office",
  'tourism.gov.mm':"Myanmar Ministry of Hotels and Tourism",
  'ilo.org':"International Labour Organization",
  'iom.int':"International Organization for Migration",
  'who.int':"World Health Organization",
  'unicef.org':"UNICEF",
  'unesco.org':"UNESCO",
  'un.org':"United Nations",
  'unhcr.org':"UN Refugee Agency",
  'ohchr.org':"UN Human Rights Office",
  'unodc.org':"UN Office on Drugs and Crime",
  'wfp.org':"World Food Programme",
  'fao.org':"Food and Agriculture Organization",
  'unwomen.org':"UN Women",
  'eworkpermit.doe.go.th':"Thailand e-WorkPermit service",
  'imi.gov.my':"Malaysia Immigration Department",
  'kdn.gov.my':"Malaysia Ministry of Home Affairs",
  'mohr.gov.my':"Malaysia Ministry of Human Resources",
  'kln.gov.my':"Malaysia Ministry of Foreign Affairs",
  'perkeso.gov.my':"Malaysia Social Security Organisation",
  'kwsp.gov.my':"Employees Provident Fund of Malaysia",
  'mom.gov.sg':"Singapore Ministry of Manpower",
  'ica.gov.sg':"Singapore Immigration and Checkpoints Authority",
  'mfa.gov.sg':"Singapore Ministry of Foreign Affairs",
  'moh.gov.sg':"Singapore Ministry of Health",
  'cpf.gov.sg':"Singapore Central Provident Fund",
  'moj.go.jp':"Japan Ministry of Justice",
  'mhlw.go.jp':"Japan Ministry of Health, Labour and Welfare",
  'otit.go.jp':"Japan Organization for Technical Intern Training",
  'mofa.go.jp':"Japan Ministry of Foreign Affairs",
  'moel.go.kr':"Korea Ministry of Employment and Labor",
  'eps.go.kr':"Korea Employment Permit System",
  'hrdkorea.or.kr':"HRD Korea",
  'hikorea.go.kr':"HiKorea immigration services",
  'mofa.go.kr':"Korea Ministry of Foreign Affairs",
  'moj.go.kr':"Korea Ministry of Justice",
  'mohre.gov.ae':"UAE Ministry of Human Resources and Emiratisation",
  'icp.gov.ae':"UAE Federal Authority for Identity, Citizenship, Customs and Port Security",
  'u.ae':"UAE Government portal",
  'mofaic.gov.ae':"UAE Ministry of Foreign Affairs",
  'hrsd.gov.sa':"Saudi Ministry of Human Resources and Social Development",
  'qiwa.sa':"Qiwa labour platform, Saudi Arabia",
  'mofa.gov.sa':"Saudi Ministry of Foreign Affairs",
  'moi.gov.sa':"Saudi Ministry of Interior",
  'mol.gov.qa':"Qatar Ministry of Labour",
  'moi.gov.qa':"Qatar Ministry of Interior",
  'hukoomi.gov.qa':"Qatar Government portal",
  'molsa.gov.qa':"Qatar Ministry of Labour and Social Affairs",
  'manpower.gov.kw':"Kuwait Public Authority of Manpower",
  'pam.gov.kw':"Kuwait Public Authority of Manpower",
  'moi.gov.kw':"Kuwait Ministry of Interior",
  'mohre.gov.om':"Oman Ministry of Labour",
  'mol.gov.om':"Oman Ministry of Labour",
  'rop.gov.om':"Royal Oman Police",
  'fm.gov.om':"Oman Foreign Ministry",
  'lmra.gov.bh':"Bahrain Labour Market Regulatory Authority",
  'mol.gov.bh':"Bahrain Ministry of Labour",
  'mohs.gov.mm':"Myanmar Ministry of Health",
  'nhrc.or.th':"Thailand National Human Rights Commission",
  'tmd.go.th':"Thailand Meteorological Department",
  'disaster.go.th':"Thailand Department of Disaster Prevention and Mitigation",
  'mapfoundationcm.org':{name:"MAP Foundation",kind:"ngo"},
  'hrdfoundation.org':{name:"Human Rights and Development Foundation",kind:"ngo"},
  'theborderconsortium.org':{name:"The Border Consortium",kind:"ngo"},
  'rescue.org':{name:"International Rescue Committee",kind:"ngo"},
  'msf.org':{name:"Médecins Sans Frontières",kind:"ngo"},
  'savethechildren.net':{name:"Save the Children",kind:"ngo"},
  'oxfam.org':{name:"Oxfam",kind:"ngo"},
  'care.org':{name:"CARE",kind:"ngo"},
  'solidaritycenter.org':{name:"Solidarity Center",kind:"ngo"},
  'earthrights.org':{name:"EarthRights International",kind:"ngo"},
  'fortifyrights.org':{name:"Fortify Rights",kind:"ngo"},
  'migrant-rights.org':{name:"Migrant-Rights.org",kind:"ngo"}
 };
 const topics=[
{id:'thai-work-permit',label:"Work permits and e-WorkPermit",country:'thailand',guides:["work"]},
  {id:'mou-recruitment',label:"MOU recruitment",country:'thailand',guides:["work"]},
  {id:'thai-visa-stay',label:"Visas and extending stay",country:'thailand',guides:["documents"]},
  {id:'thai-labour-rights-minimum-wage',label:"Labour rights and minimum wage",country:'thailand',guides:["work"]},
  {id:'thai-social-security',label:"Social security",country:'thailand',guides:["work"]},
  {id:'thai-healthcare',label:"Healthcare",country:'thailand',guides:["healthcare"]},
  {id:'myanmar-embassy-bangkok',label:"Myanmar Embassy in Bangkok",country:'thailand',guides:[]},
  {id:'complaint-hotlines',label:"Complaint hotlines and help",country:'thailand',guides:[]},
  {id:'thai-90-day-reporting',label:"90-day reporting",country:'thailand',guides:["documents"]},
  {id:'thai-housing',label:"Housing",country:'thailand',guides:["daily"]},
  {id:'thai-transport',label:"Transport",country:'thailand',guides:["daily"]},
  {id:'thai-phone-internet',label:"Phone and internet",country:'thailand',guides:["daily"]},
  {id:'thai-food-shopping',label:"Food and shopping",country:'thailand',guides:["daily"]},
  {id:'thai-child-education',label:"School and learning for children",country:'thailand',guides:["family"]},
  {id:'thai-language-learning',label:"Learning Thai",country:'thailand',guides:["family"]},
  {id:'skills-training',label:"Skills and vocational training",country:'thailand',guides:["work"]},
  {id:'employment-contracts',label:"Employment contracts and recruitment fees",country:'thailand',guides:["work"]},
  {id:'banking-savings',label:"Banking, pay and savings",country:'thailand',guides:["work"]},
  {id:'myanmar-overseas-employment',label:"Myanmar overseas employment and agencies",country:'myanmar',guides:["leaving"]},
  {id:'myanmar-owic',label:"Overseas worker identification cards",country:'myanmar',guides:["leaving"]},
  {id:'myanmar-passports-ci-pj',label:"Passports, CI and PJ documents",country:'myanmar',guides:["documents","leaving"]},
  {id:'myanmar-consulates-thailand',label:"Myanmar consulates in Thailand",country:'thailand',guides:["leaving"]},
  {id:'pre-departure',label:"Preparing to leave Myanmar",country:'myanmar',guides:["leaving"]},
  {id:'official-remittances',label:"Sending money to Myanmar through banks",country:'myanmar',guides:["leaving"]},
  {id:'ilo-iom-migration-guidance',label:"ILO and IOM migration guidance",country:'myanmar',countries:['myanmar','thailand'],guides:["leaving"]},
  {id:'return-to-myanmar',label:"Returning to Myanmar",country:'myanmar',countries:['myanmar','thailand'],guides:[]},
  {id:'birth-family-documents',label:"Birth registration and family documents",country:'thailand',guides:["documents"]},
  {id:'workplace-injury',label:"Workplace injuries and conditions",country:'thailand',guides:["work"]},
  {id:'women-vulnerable-workers',label:"Support for women and families",country:'thailand',guides:["family"]},
  {id:'trafficking-protection',label:"Recognising exploitation and getting help",country:'thailand',countries:['thailand','myanmar'],guides:[]},
  {id:'myanmar-health-and-support',label:"Health and support in Myanmar",country:'myanmar',guides:["healthcare"]},
  {id:'pink-card-nv',label:"Pink card and NV documents",country:'thailand',guides:["documents"]},
  {id:'thai-overstay',label:"Overstay, fines and leaving",country:'thailand',guides:["documents"]},
  {id:'thai-weather-disaster',label:"Weather and disaster alerts in Thailand",country:'thailand',guides:["daily"]},
  {id:'ngo-support-thailand',label:"NGO support services in Thailand",country:'thailand',guides:[]},
  {id:'my-work-permit',label:"Work permits in Malaysia",country:'malaysia',guides:["work"]},
  {id:'my-immigration',label:"Immigration and passes in Malaysia",country:'malaysia',guides:["documents"]},
  {id:'my-labour-rights',label:"Labour rights in Malaysia",country:'malaysia',guides:["work"]},
  {id:'my-recruitment',label:"Recruitment to Malaysia",country:'malaysia',guides:["leaving"]},
  {id:'my-healthcare',label:"Healthcare in Malaysia",country:'malaysia',guides:["healthcare"]},
  {id:'my-socso-epf',label:"SOCSO and EPF in Malaysia",country:'malaysia',guides:["work"]},
  {id:'my-embassy',label:"Myanmar Embassy in Malaysia",country:'malaysia',guides:["leaving"]},
  {id:'my-complaints',label:"Complaints and help in Malaysia",country:'malaysia',guides:[]},
  {id:'sg-work-pass',label:"Work passes in Singapore",country:'singapore',guides:["work"]},
  {id:'sg-mom-rules',label:"MOM employment rules",country:'singapore',guides:["work"]},
  {id:'sg-healthcare',label:"Healthcare in Singapore",country:'singapore',guides:["healthcare"]},
  {id:'sg-embassy',label:"Myanmar Embassy in Singapore",country:'singapore',guides:["leaving"]},
  {id:'jp-ssw',label:"Specified Skilled Worker in Japan",country:'japan',guides:["work"]},
  {id:'jp-titp',label:"Technical Intern Training in Japan",country:'japan',guides:["work"]},
  {id:'jp-immigration',label:"Immigration and residence in Japan",country:'japan',guides:["documents"]},
  {id:'jp-embassy',label:"Myanmar Embassy in Japan",country:'japan',guides:["leaving"]},
  {id:'kr-eps',label:"Employment Permit System in Korea",country:'korea',guides:["work"]},
  {id:'kr-hrd',label:"HRD Korea worker information",country:'korea',guides:["work"]},
  {id:'kr-immigration',label:"Immigration and stay in Korea",country:'korea',guides:["documents"]},
  {id:'kr-embassy',label:"Myanmar Embassy in Korea",country:'korea',guides:["leaving"]},
  {id:'ae-labour',label:"Work and residence in the UAE",country:'uae',guides:["work"]},
  {id:'sa-labour',label:"Work and residence in Saudi Arabia",country:'saudi',guides:["work"]},
  {id:'qa-labour',label:"Work and residence in Qatar",country:'qatar',guides:["work"]},
  {id:'kw-labour',label:"Work and residence in Kuwait",country:'kuwait',guides:["work"]},
  {id:'om-labour',label:"Work and residence in Oman",country:'oman',guides:["work"]},
  {id:'bh-labour',label:"Work and residence in Bahrain",country:'bahrain',guides:["work"]},
  {id:'gulf-recruitment',label:"Recruitment to Gulf countries",country:'uae',guides:["leaving"]},
  {id:'gulf-complaints',label:"Complaints and help in Gulf countries",country:'uae',guides:[]},
  {id:'myanmar-national-service',label:"National service law updates",country:'myanmar',guides:["leaving"]},
  {id:'myanmar-disaster-alerts',label:"Disaster and emergency alerts in Myanmar",country:'myanmar',guides:["healthcare"]},
  {id:'myanmar-hospitals',label:"Hospitals and clinics in Myanmar",country:'myanmar',guides:["healthcare"]},
  {id:'ngo-support-global',label:"NGO support for Myanmar workers abroad",country:'myanmar',guides:[]},
  {id:'my-overstay',label:"Overstay and leaving Malaysia",country:'malaysia',guides:["documents"]},
  {id:'sg-cpf',label:"CPF and pay in Singapore",country:'singapore',guides:["work"]},
  {id:'jp-labour-rights',label:"Labour rights in Japan",country:'japan',guides:["work"]},
  {id:'kr-labour-rights',label:"Labour rights in Korea",country:'korea',guides:["work"]},
  {id:'gulf-healthcare',label:"Healthcare in Gulf countries",country:'uae',guides:["healthcare"]},
  {id:'thai-change-employer',label:"Changing employer in Thailand",country:'thailand',guides:["work"]}
 ];
 const destinations=[
{id:'thailand',label:"Thailand",countries:["thailand"]},
  {id:'malaysia',label:"Malaysia",countries:["malaysia"]},
  {id:'singapore',label:"Singapore",countries:["singapore"]},
  {id:'japan',label:"Japan",countries:["japan"]},
  {id:'korea',label:"South Korea",countries:["korea"]},
  {id:'gulf',label:"Gulf",countries:["uae","saudi","qatar","kuwait","oman","bahrain"]},
  {id:'myanmar',label:"Myanmar",countries:["myanmar"]}
 ];
 const guides=[
  {id:'healthcare',label:'Health and support'},
  {id:'daily',label:'Everyday life'},
  {id:'documents',label:'Documents and dates'},
  {id:'work',label:'Work and earnings'},
  {id:'family',label:'Family and learning'},
  {id:'leaving',label:'Preparing to leave Myanmar'}
 ];
 const copy={
  officialSources:'Official sources',
  recentNotices:'Recent official notices',
  dateNotListed:'Date not listed',
  showMoreSources:'Show more official sources',
  showMoreNotices:'Show more notices',
  unavailable:'Official sources could not be loaded. The rest of Lift still works.',
  loading:'Official sources are loading.',
  emptySources:'No official sources for this topic yet.',
  emptyNotices:'No recent official notices in this list.',
  disclaimer:'These links are collected automatically from government, embassy and United Nations websites, and from NGOs labeled NGO. Publication dates come from the search results and may be missing or inaccurate. Some linked pages are in Thai, Myanmar or another language. Check the original page for the latest information. Lift does not speak for these publishers and does not replace advice from the responsible office or a qualified adviser.',
  filterTopic:'Filter by topic',
  filterDestination:'Filter by destination',
  allTopics:'All topics',
  allDestinations:'All destinations',
  ngoLabel:'NGO',
  openPage:'Open page',
  browseTopics:'Browse official sources by topic',
  myanmarSide:'Information for people preparing in Myanmar'
 };
 function escapeText(value){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
 function officialDomain(raw,domains){
  let u;
  try{u=new URL(raw);}catch{return null;}
  if(u.protocol!=='https:'&&u.protocol!=='http:')return null;
  if(u.username||u.password||u.port)return null;
  const host=u.hostname.toLowerCase().replace(/\.$/,'');
  return Object.keys(domains||officialDomains).sort((a,b)=>b.length-a.length).find(d=>host===d||host.endsWith('.'+d))||null;
 }
 function allowedHttpsUrl(raw,domains){
  let u;
  try{u=new URL(raw);}catch{return null;}
  if(u.protocol!=='https:')return null;
  if(u.username||u.password||u.port)return null;
  return officialDomain(u.href,domains||officialDomains)?u.href:null;
 }
 function formatPublishedDate(iso){
  if(!iso)return copy.dateNotListed;
  const time=Date.parse(iso);
  if(!Number.isFinite(time))return copy.dateNotListed;
  const d=new Date(time);
  const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
  return d.getUTCDate()+' '+months[d.getUTCMonth()]+' '+d.getUTCFullYear();
 }
 function isRecentNotice(iso,now){
  const time=Date.parse(iso);
  const current=now instanceof Date?now.getTime():Date.parse(now);
  if(!Number.isFinite(time)||!Number.isFinite(current))return false;
  return time>=current-NOTICE_DAYS*DAY&&time<=current;
 }
 function publisherKind(key){
  const value=officialDomains[key];
  return value&&typeof value==='object'&&value.kind==='ngo'?'ngo':'official';
 }
 function destinationCountries(id){
  const dest=destinations.find(d=>d.id===id);
  return dest?dest.countries:[];
 }
 function topicCountries(topic){
  if(Array.isArray(topic?.countries)&&topic.countries.length)return topic.countries;
  return topic?.country?[topic.country]:[];
 }
 function topicMatchesDestination(topic,destinationId){
  if(!destinationId)return true;
  const dest=destinationCountries(destinationId);
  return topicCountries(topic).some(c=>dest.includes(c));
 }
 function recordCountry(item){
  if(item&&item.country)return item.country;
  return (topics.find(t=>t.id===item?.topic)||{}).country||'';
 }
 function recordCountries(item){
  if(Array.isArray(item?.countries)&&item.countries.length)return item.countries;
  const topic=topics.find(t=>t.id===item?.topic);
  if(topic)return topicCountries(topic);
  return item?.country?[item.country]:[];
 }
 function recordMatchesDestination(item,destinationId){
  if(!destinationId)return true;
  const dest=destinationCountries(destinationId);
  return recordCountries(item).some(c=>dest.includes(c));
 }
 function usableRecord(record){
  if(!record||typeof record!=='object')return null;
  const url=allowedHttpsUrl(record.url);
  if(!url)return null;
  const title=String(record.title||'').trim();
  if(!title||AVOID.test(title))return null;
  const excerpt=typeof record.excerpt==='string'&&record.excerpt.trim()&&!AVOID.test(record.excerpt)?record.excerpt.trim():'';
  const host=new URL(url).hostname.replace(/^www\./,'');
  const domainKey=officialDomain(url);
  const kind=record.kind==='ngo'||publisherKind(domainKey)==='ngo'?'ngo':'official';
  const countries=recordCountries(record);
  return {topic:String(record.topic||''),title,url,domain:host,publishedDate:record.publishedDate||null,excerpt,kind,country:String(record.country||recordCountry(record)||''),countries};
 }
 function filterSources(records,topicId,destinationId){
  const list=Array.isArray(records)?records:[];
  return list.map(usableRecord).filter(item=>item&&(!topicId||item.topic===topicId)&&recordMatchesDestination(item,destinationId));
 }
 function filterNotices(records,topicId,now,destinationId){
  const list=Array.isArray(records)?records:[];
  const current=now||new Date();
  return list.map(usableRecord).filter(item=>item&&isRecentNotice(item.publishedDate,current)&&(!topicId||item.topic===topicId)&&recordMatchesDestination(item,destinationId))
   .sort((a,b)=>Date.parse(b.publishedDate)-Date.parse(a.publishedDate));
 }
 function topicLabel(id){return (topics.find(t=>t.id===id)||{}).label||id;}
 function topicsForGuide(guideId){return topics.filter(t=>t.guides.includes(guideId));}
 function destinationFilter(selectedDestination){
  const options=['<option value="">'+escapeText(copy.allDestinations)+'</option>']
   .concat(destinations.map(d=>`<option value="${escapeText(d.id)}" ${d.id===selectedDestination?'selected':''}>${escapeText(d.label)}</option>`)).join('');
  return `<div><label class="search-label" for="official-destination-filter">${escapeText(copy.filterDestination)}</label><select class="form-input" id="official-destination-filter" data-user-content>${options}</select></div>`;
 }
 function renderItems(items,moreLabel){
  if(!items.length)return '';
  const row=item=>{
   const kindBit=item.kind==='ngo'?escapeText(copy.ngoLabel)+' · ':'';
   const excerpt=item.excerpt?`<p class="official-excerpt">${escapeText(item.excerpt)}</p>`:'';
   return `<li class="official-item" data-user-content><a href="${escapeText(item.url)}" target="_blank" rel="noopener noreferrer">${escapeText(item.title)}</a>${excerpt}<p class="official-meta">${kindBit}${escapeText(item.domain)} · ${escapeText(formatPublishedDate(item.publishedDate))}</p></li>`;
  };
  const first=items.slice(0,PREVIEW_COUNT).map(row).join('');
  const rest=items.slice(PREVIEW_COUNT);
  return `<ul class="official-list">${first}</ul>${rest.length?`<details class="official-more"><summary>${escapeText(moreLabel)}</summary><ul class="official-list">${rest.map(row).join('')}</ul></details>`:''}`;
 }
 function renderTopicBlock(topicId,sources,destinationId){
  const items=filterSources(sources,topicId,destinationId);
  return `<section class="official-topic" data-official-topic="${escapeText(topicId)}"><h3 data-user-content>${escapeText(topicLabel(topicId))}</h3>${items.length?renderItems(items,copy.showMoreSources):`<p data-user-content>${escapeText(copy.emptySources)}</p>`}</section>`;
 }
 function renderGuide(guideId,sources){
  const guide=guides.find(g=>g.id===guideId);
  if(!guide)return '';
  const topicIds=topicsForGuide(guideId).map(t=>t.id);
  const blocks=topicIds.map(id=>renderTopicBlock(id,sources)).join('');
  return `<section class="content-card official-sources" data-official-guide="${escapeText(guideId)}"><h2>${escapeText(copy.officialSources)}</h2><p>${escapeText(guide.label)}</p>${blocks}<p class="dialog-note" data-user-content>${escapeText(copy.disclaimer)}</p></section>`;
 }
function resolveFilters(selectedTopic,selectedGuide,selectedDestination,prefer){
  let destinationId=selectedDestination&&destinations.some(d=>d.id===selectedDestination)?selectedDestination:'';
  let guideId=!selectedTopic&&selectedGuide&&guides.some(g=>g.id===selectedGuide)?selectedGuide:'';
  if(guideId&&destinationId&&!topicsForGuide(guideId).some(t=>topicMatchesDestination(t,destinationId))){
   if(prefer==='destination')guideId='';
   else destinationId='';
  }
  const available=topics.filter(t=>topicMatchesDestination(t,destinationId));
  const topicId=selectedTopic&&available.some(t=>t.id===selectedTopic)?selectedTopic:'';
  if(topicId)guideId='';
  return {destinationId,guideId,topicId,available};
 }
function renderCatalog(sources,selectedTopic,selectedGuide,selectedDestination,prefer){
  const {destinationId,guideId,topicId,available}=resolveFilters(selectedTopic,selectedGuide,selectedDestination,prefer);
  const guide=guideId?guides.find(g=>g.id===guideId):null;
  const topicChoices=available;
  const options=['<option value="">'+escapeText(copy.allTopics)+'</option>']
   .concat(guide?[`<option value="guide:${escapeText(guide.id)}" selected>${escapeText(guide.label)}</option>`]:[])
   .concat(topicChoices.map(t=>`<option value="${escapeText(t.id)}" ${t.id===topicId?'selected':''}>${escapeText(t.label)}</option>`)).join('');
  const shown=topicId?available.filter(t=>t.id===topicId):guideId?topicsForGuide(guideId).filter(t=>topicMatchesDestination(t,destinationId)):available;
  const headingNote=guideId?guides.find(g=>g.id===guideId).label:copy.browseTopics;
  const myanmarNote=guideId==='leaving'||destinationId==='myanmar'?`<p class="dialog-note" data-user-content>${escapeText(copy.myanmarSide)}</p>`:'';
  return `<section class="content-card official-sources" data-official-catalog><h2>${escapeText(copy.officialSources)}</h2><p>${escapeText(headingNote)}</p><div class="official-filters">${destinationFilter(destinationId)}<div><label class="search-label" for="official-topic-filter">${escapeText(copy.filterTopic)}</label><select class="form-input" id="official-topic-filter" data-user-content>${options}</select></div></div>${myanmarNote}${shown.map(t=>renderTopicBlock(t.id,sources,destinationId)).join('')}<p class="dialog-note" data-user-content>${escapeText(copy.disclaimer)}</p></section>`;
}
 function renderNotices(notices,selectedTopic,now,selectedDestination){
  const destinationId=selectedDestination&&destinations.some(d=>d.id===selectedDestination)?selectedDestination:'';
  const available=topics.filter(t=>topicMatchesDestination(t,destinationId));
  const topicId=selectedTopic&&available.some(t=>t.id===selectedTopic)?selectedTopic:'';
  const items=filterNotices(notices,topicId,now,destinationId);
  const options=['<option value="">'+escapeText(copy.allTopics)+'</option>'].concat(available.map(t=>`<option value="${escapeText(t.id)}" ${t.id===topicId?'selected':''}>${escapeText(t.label)}</option>`)).join('');
  return `<section class="content-card official-notices" data-official-notices><h2>${escapeText(copy.recentNotices)}</h2><div class="official-filters">${destinationFilter(destinationId)}<div><label class="search-label" for="official-notice-filter">${escapeText(copy.filterTopic)}</label><select class="form-input" id="official-notice-filter" data-user-content>${options}</select></div></div>${items.length?renderItems(items,copy.showMoreNotices):`<p data-user-content>${escapeText(copy.emptyNotices)}</p>`}<p class="dialog-note" data-user-content>${escapeText(copy.disclaimer)}</p></section>`;
 }
 function renderUnavailable(){return `<section class="content-card official-sources" data-official-fallback><h2>${escapeText(copy.officialSources)}</h2><p>${escapeText(copy.unavailable)}</p></section>`;}
 function renderMountPlaceholder(kind){return `<div class="official-mount" data-official-mount="${escapeText(kind)}"><p class="dialog-note">${escapeText(copy.officialSources)}</p></div>`;}
 const api={officialDomains,topics,guides,destinations,copy,NOTICE_DAYS,PREVIEW_COUNT,escapeText,officialDomain,allowedHttpsUrl,formatPublishedDate,isRecentNotice,usableRecord,filterSources,filterNotices,topicLabel,topicsForGuide,topicMatchesDestination,destinationCountries,resolveFilters,renderItems,renderTopicBlock,renderGuide,renderCatalog,renderNotices,renderUnavailable,renderMountPlaceholder};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.LiftOfficialSources=api;
})(typeof window==='undefined'?globalThis:window);
