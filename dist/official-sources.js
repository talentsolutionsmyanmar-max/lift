(function(root){
 'use strict';
 const DAY=86400000;
 const NOTICE_DAYS=90;
 const PREVIEW_COUNT=3;
 const AVOID=/\b(?:un)?safe(?:ty|ly|r|st)?\b|\b(?:il)?legal(?:ly|ity)?\b|\b(?:un)?verif(?:y|ied|ies|ying|ication|iable)\w*|\bscam\w*/i;
 const officialDomains={
  'mol.go.th':'Thailand Ministry of Labour',
  'doe.go.th':'Thailand Department of Employment',
  'labour.go.th':'Thailand Department of Labour Protection and Welfare',
  'dsd.go.th':'Thailand Department of Skill Development',
  'immigration.go.th':'Thailand Immigration Bureau',
  'sso.go.th':'Thailand Social Security Office',
  'mfa.go.th':'Thailand Ministry of Foreign Affairs',
  'thaievisa.go.th':'Thailand e-Visa service',
  'moph.go.th':'Thailand Ministry of Public Health',
  'nhso.go.th':'Thailand National Health Security Office',
  'niems.go.th':'Thailand National Institute for Emergency Medicine',
  'm-society.go.th':'Thailand Ministry of Social Development and Human Security',
  'moe.go.th':'Thailand Ministry of Education',
  'dopa.go.th':'Thailand Department of Provincial Administration',
  'thaigov.go.th':'Royal Thai Government',
  'prd.go.th':'Thailand Government Public Relations Department',
  'thailand.go.th':'Thailand Government Portal',
  'ocpb.go.th':'Thailand Office of the Consumer Protection Board',
  'nbtc.go.th':'Thailand National Broadcasting and Telecommunications Commission',
  'mot.go.th':'Thailand Ministry of Transport',
  'dlt.go.th':'Thailand Department of Land Transport',
  'otp.go.th':'Thailand Office of Transport and Traffic Policy and Planning',
  'bangkok.go.th':'Bangkok Metropolitan Administration',
  'nha.go.th':'Thailand National Housing Authority',
  'acfs.go.th':'Thailand National Bureau of Agricultural Commodity and Food Standards',
  'dol.go.th':'Thailand Department of Lands',
  'bot.or.th':'Bank of Thailand',
  'mofa.gov.mm':'Myanmar Ministry of Foreign Affairs',
  'mol.gov.mm':'Myanmar Ministry of Labour',
  'passport.gov.mm':'Myanmar Passport Issuing Office',
  'cbm.gov.mm':'Central Bank of Myanmar',
  'moi.gov.mm':'Myanmar Ministry of Information',
  'myanmar.gov.mm':'Myanmar Government Portal',
  'presoffministry.gov.mm':'Myanmar Ministries of the President\'s Office',
  'tourism.gov.mm':'Myanmar Ministry of Hotels and Tourism',
  'ilo.org':'International Labour Organization',
  'iom.int':'International Organization for Migration',
  'who.int':'World Health Organization',
  'unicef.org':'UNICEF',
  'unesco.org':'UNESCO',
  'un.org':'United Nations',
  'unhcr.org':'UN Refugee Agency',
  'ohchr.org':'UN Human Rights Office',
  'unodc.org':'UN Office on Drugs and Crime',
  'wfp.org':'World Food Programme',
  'fao.org':'Food and Agriculture Organization',
  'unwomen.org':'UN Women',
  'eworkpermit.doe.go.th':'Thailand e-WorkPermit service'
 };
 const topics=[
  {id:'thai-work-permit',label:'Work permits and e-WorkPermit',guides:['work']},
  {id:'mou-recruitment',label:'MOU recruitment',guides:['work']},
  {id:'thai-visa-stay',label:'Visas and extending stay',guides:['documents']},
  {id:'thai-labour-rights-minimum-wage',label:'Labour rights and minimum wage',guides:['work']},
  {id:'thai-social-security',label:'Social security',guides:['work']},
  {id:'thai-healthcare',label:'Healthcare',guides:['healthcare']},
  {id:'myanmar-embassy-bangkok',label:'Myanmar Embassy in Bangkok',guides:[]},
  {id:'complaint-hotlines',label:'Complaint hotlines and help',guides:[]},
  {id:'thai-90-day-reporting',label:'90-day reporting',guides:['documents']},
  {id:'thai-housing',label:'Housing',guides:['daily']},
  {id:'thai-transport',label:'Transport',guides:['daily']},
  {id:'thai-phone-internet',label:'Phone and internet',guides:['daily']},
  {id:'thai-food-shopping',label:'Food and shopping',guides:['daily']},
  {id:'thai-child-education',label:'School and learning for children',guides:['family']},
  {id:'thai-language-learning',label:'Learning Thai',guides:['family']},
  {id:'skills-training',label:'Skills and vocational training',guides:['work']},
  {id:'employment-contracts',label:'Employment contracts and recruitment fees',guides:['work']},
  {id:'banking-savings',label:'Banking, pay and savings',guides:['work']},
  {id:'myanmar-overseas-employment',label:'Myanmar overseas employment and agencies',guides:['leaving']},
  {id:'myanmar-owic',label:'Overseas worker identification cards',guides:['leaving']},
  {id:'myanmar-passports-ci-pj',label:'Passports, CI and PJ documents',guides:['documents','leaving']},
  {id:'myanmar-consulates-thailand',label:'Myanmar consulates in Thailand',guides:['leaving']},
  {id:'pre-departure',label:'Preparing to leave Myanmar',guides:['leaving']},
  {id:'official-remittances',label:'Sending money to Myanmar through banks',guides:['leaving']},
  {id:'ilo-iom-migration-guidance',label:'ILO and IOM migration guidance',guides:['leaving']},
  {id:'return-to-myanmar',label:'Returning to Myanmar',guides:[]},
  {id:'birth-family-documents',label:'Birth registration and family documents',guides:['documents']},
  {id:'workplace-injury',label:'Workplace injuries and conditions',guides:['work']},
  {id:'women-vulnerable-workers',label:'Support for women and families',guides:['family']},
  {id:'trafficking-protection',label:'Recognising exploitation and getting help',guides:[]},
  {id:'myanmar-health-and-support',label:'Health and support in Myanmar',guides:['healthcare']}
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
  disclaimer:'These links are collected automatically. Publication dates come from the search results and may be missing or inaccurate. Some linked pages are in Thai or Myanmar. Check the original page for the latest information. Lift does not speak for these publishers and does not replace advice from the responsible office or a qualified adviser.',
  filterTopic:'Filter by topic',
  allTopics:'All topics',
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
 function usableRecord(record){
  if(!record||typeof record!=='object')return null;
  const url=allowedHttpsUrl(record.url);
  if(!url)return null;
  const title=String(record.title||'').trim();
  if(!title||AVOID.test(title))return null;
  return {topic:String(record.topic||''),title,url,domain:new URL(url).hostname.replace(/^www\./,''),publishedDate:record.publishedDate||null};
 }
 function filterSources(records,topicId){
  const list=Array.isArray(records)?records:[];
  return list.map(usableRecord).filter(item=>item&&(!topicId||item.topic===topicId));
 }
 function filterNotices(records,topicId,now){
  const list=Array.isArray(records)?records:[];
  const current=now||new Date();
  return list.map(usableRecord).filter(item=>item&&isRecentNotice(item.publishedDate,current)&&(!topicId||item.topic===topicId))
   .sort((a,b)=>Date.parse(b.publishedDate)-Date.parse(a.publishedDate));
 }
 function topicLabel(id){return (topics.find(t=>t.id===id)||{}).label||id;}
 function topicsForGuide(guideId){return topics.filter(t=>t.guides.includes(guideId));}
 function renderItems(items,moreLabel){
  if(!items.length)return '';
  const row=item=>`<li class="official-item" data-user-content><a href="${escapeText(item.url)}" target="_blank" rel="noopener noreferrer">${escapeText(item.title)}</a><p class="official-meta">${escapeText(item.domain)} · ${escapeText(formatPublishedDate(item.publishedDate))}</p></li>`;
  const first=items.slice(0,PREVIEW_COUNT).map(row).join('');
  const rest=items.slice(PREVIEW_COUNT);
  return `<ul class="official-list">${first}</ul>${rest.length?`<details class="official-more"><summary>${escapeText(moreLabel)}</summary><ul class="official-list">${rest.map(row).join('')}</ul></details>`:''}`;
 }
 function renderTopicBlock(topicId,sources){
  const items=filterSources(sources,topicId);
  return `<section class="official-topic" data-official-topic="${escapeText(topicId)}"><h3 data-user-content>${escapeText(topicLabel(topicId))}</h3>${items.length?renderItems(items,copy.showMoreSources):`<p data-user-content>${escapeText(copy.emptySources)}</p>`}</section>`;
 }
 function renderGuide(guideId,sources){
  const guide=guides.find(g=>g.id===guideId);
  if(!guide)return '';
  const topicIds=topicsForGuide(guideId).map(t=>t.id);
  const blocks=topicIds.map(id=>renderTopicBlock(id,sources)).join('');
  return `<section class="content-card official-sources" data-official-guide="${escapeText(guideId)}"><h2>${escapeText(copy.officialSources)}</h2><p>${escapeText(guide.label)}</p>${blocks}<p class="dialog-note" data-user-content>${escapeText(copy.disclaimer)}</p></section>`;
 }
function renderCatalog(sources,selectedTopic,selectedGuide){
  const topicId=selectedTopic&&topics.some(t=>t.id===selectedTopic)?selectedTopic:'';
  const guideId=!topicId&&selectedGuide&&guides.some(g=>g.id===selectedGuide)?selectedGuide:'';
  const guide=guideId?guides.find(g=>g.id===guideId):null;
  const options=['<option value="">'+escapeText(copy.allTopics)+'</option>']
   .concat(guide?[`<option value="guide:${escapeText(guide.id)}" selected>${escapeText(guide.label)}</option>`]:[])
   .concat(topics.map(t=>`<option value="${escapeText(t.id)}" ${t.id===topicId?'selected':''}>${escapeText(t.label)}</option>`)).join('');
  const shown=topicId?topics.filter(t=>t.id===topicId):guideId?topicsForGuide(guideId):topics;
  const headingNote=guideId?guides.find(g=>g.id===guideId).label:copy.browseTopics;
  const myanmarNote=guideId==='leaving'?`<p class="dialog-note" data-user-content>${escapeText(copy.myanmarSide)}</p>`:'';
  return `<section class="content-card official-sources" data-official-catalog><h2>${escapeText(copy.officialSources)}</h2><p>${escapeText(headingNote)}</p><label class="search-label" for="official-topic-filter">${escapeText(copy.filterTopic)}</label><select class="form-input" id="official-topic-filter" data-user-content>${options}</select>${myanmarNote}${shown.map(t=>renderTopicBlock(t.id,sources)).join('')}<p class="dialog-note" data-user-content>${escapeText(copy.disclaimer)}</p></section>`;
}
 function renderNotices(notices,selectedTopic,now){
  const topicId=selectedTopic&&topics.some(t=>t.id===selectedTopic)?selectedTopic:'';
  const items=filterNotices(notices,topicId,now);
  const options=['<option value="">'+escapeText(copy.allTopics)+'</option>'].concat(topics.map(t=>`<option value="${escapeText(t.id)}" ${t.id===topicId?'selected':''}>${escapeText(t.label)}</option>`)).join('');
  return `<section class="content-card official-notices" data-official-notices><h2>${escapeText(copy.recentNotices)}</h2><label class="search-label" for="official-notice-filter">${escapeText(copy.filterTopic)}</label><select class="form-input" id="official-notice-filter" data-user-content>${options}</select>${items.length?renderItems(items,copy.showMoreNotices):`<p data-user-content>${escapeText(copy.emptyNotices)}</p>`}<p class="dialog-note" data-user-content>${escapeText(copy.disclaimer)}</p></section>`;
 }
 function renderUnavailable(){return `<section class="content-card official-sources" data-official-fallback><h2>${escapeText(copy.officialSources)}</h2><p>${escapeText(copy.unavailable)}</p></section>`;}
 function renderMountPlaceholder(kind){return `<div class="official-mount" data-official-mount="${escapeText(kind)}"><p class="dialog-note">${escapeText(copy.officialSources)}</p></div>`;}
 const api={officialDomains,topics,guides,copy,NOTICE_DAYS,PREVIEW_COUNT,escapeText,officialDomain,allowedHttpsUrl,formatPublishedDate,isRecentNotice,usableRecord,filterSources,filterNotices,topicLabel,topicsForGuide,renderItems,renderTopicBlock,renderGuide,renderCatalog,renderNotices,renderUnavailable,renderMountPlaceholder};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.LiftOfficialSources=api;
})(typeof window==='undefined'?globalThis:window);
