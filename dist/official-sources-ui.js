'use strict';
const officialCopy=LiftOfficialSources.copy;
let officialSourcesData=null;
let officialNoticesData=null;
let officialLoadState='loading';
let officialTopic='';
let officialGuide='';
let officialNoticeTopic='';
let officialDestination='';
let officialPrefer='guide';
const officialPages=['./data/official-sources.json','./data/notices-baseline.json'];

function officialMountHtml(kind){
 if(officialLoadState==='missing')return LiftOfficialSources.renderUnavailable();
 if(officialLoadState!=='ready')return `<section class="content-card official-sources"><h2>${LiftOfficialSources.escapeText(officialCopy.officialSources)}</h2><p class="dialog-note">${LiftOfficialSources.escapeText(officialCopy.loading)}</p></section>`;
 if(kind==='catalog')return LiftOfficialSources.renderCatalog(officialSourcesData,officialTopic,officialGuide,officialDestination,officialPrefer);
 if(kind==='notices')return LiftOfficialSources.renderNotices(officialNoticesData,officialNoticeTopic,undefined,officialDestination);
 if(kind==='notices-preview')return LiftOfficialSources.renderNotices(officialNoticesData,officialNoticeTopic,undefined,officialDestination);
 if(LiftOfficialSources.guides.some(g=>g.id===kind))return LiftOfficialSources.renderGuide(kind,officialSourcesData);
 if(kind==='community-links'){
  return `<section class="content-card official-sources"><h2>${LiftOfficialSources.escapeText(officialCopy.officialSources)}</h2><div class="companion-secondary"><a href="#official-sources" data-official-guide="healthcare">${LiftOfficialSources.escapeText('Health and support')}</a><a href="#official-sources" data-official-guide="work">${LiftOfficialSources.escapeText('Work and earnings')}</a><a href="#notices">${LiftOfficialSources.escapeText(officialCopy.recentNotices)}</a></div></section>`;
 }
 return '';
}

function fillOfficialMounts(){
 for(const el of document.querySelectorAll('[data-official-mount]')){
  el.innerHTML=officialMountHtml(el.dataset.officialMount);
 }
 if(typeof paintIcons==='function')paintIcons();
 if(window.LiftI18n)LiftI18n.render();
}

function officialSourcesPage(){
 return `<div data-official-mount="catalog"></div><p><a class="secondary" href="#notices">${LiftOfficialSources.escapeText(officialCopy.recentNotices)}</a></p>`;
}
function officialNoticesPage(){
 return `<div data-official-mount="notices"></div><p><a class="secondary" href="#official-sources">${LiftOfficialSources.escapeText(officialCopy.officialSources)}</a></p>`;
}

if(typeof everydayPage==='function'){const previousEveryday=everydayPage;everydayPage=function(){return previousEveryday()+LiftOfficialSources.renderMountPlaceholder('daily');};}
if(typeof datesPage==='function'){const previousDates=datesPage;datesPage=function(){return previousDates()+LiftOfficialSources.renderMountPlaceholder('documents');};}
if(typeof familyPage==='function'){const previousFamily=familyPage;familyPage=function(){return previousFamily()+LiftOfficialSources.renderMountPlaceholder('family');};}
if(typeof communityPage==='function'){const previousCommunity=communityPage;communityPage=function(){return previousCommunity()+LiftOfficialSources.renderMountPlaceholder('community-links');};}
if(typeof preparationPage==='function'){const previousPrepare=preparationPage;preparationPage=function(){return previousPrepare()+LiftOfficialSources.renderMountPlaceholder('leaving');};}
if(typeof resourcePage==='function'){
 const previousResources=resourcePage;
 resourcePage=function(){
  return previousResources()+`<section class="content-card official-sources"><h2>${LiftOfficialSources.escapeText(officialCopy.officialSources)}</h2><p>${LiftOfficialSources.escapeText(officialCopy.browseTopics)}</p><div class="companion-secondary"><a href="#official-sources">${LiftOfficialSources.escapeText(officialCopy.officialSources)}</a><a href="#notices">${LiftOfficialSources.escapeText(officialCopy.recentNotices)}</a></div><p class="dialog-note" data-user-content>${LiftOfficialSources.escapeText(officialCopy.disclaimer)}</p></section>`+LiftOfficialSources.renderMountPlaceholder('notices-preview');
 };
}
if(typeof lifePage==='function'){
 const previousLife=lifePage;
 lifePage=function(){
  return previousLife()+`<section class="content-card official-sources"><h2>${LiftOfficialSources.escapeText(officialCopy.officialSources)}</h2><div class="companion-secondary"><a href="#official-sources">${LiftOfficialSources.escapeText(officialCopy.browseTopics)}</a><a href="#notices">${LiftOfficialSources.escapeText(officialCopy.recentNotices)}</a></div></section>`;
 };
}

const officialBaseRoute=route;
route=function(){
 officialBaseRoute();
 fillOfficialMounts();
};

document.addEventListener('change',event=>{
 if(event.target.id==='official-destination-filter'){
  officialPrefer='destination';
  officialDestination=event.target.value;
  if(officialGuide&&!LiftOfficialSources.topicsForGuide(officialGuide).some(t=>LiftOfficialSources.topicMatchesDestination(t,officialDestination)))officialGuide='';
  if(officialTopic){
   const topic=LiftOfficialSources.topics.find(t=>t.id===officialTopic);
   if(!topic||!LiftOfficialSources.topicMatchesDestination(topic,officialDestination))officialTopic='';
  }
  if(officialNoticeTopic){
   const topic=LiftOfficialSources.topics.find(t=>t.id===officialNoticeTopic);
   if(!topic||!LiftOfficialSources.topicMatchesDestination(topic,officialDestination))officialNoticeTopic='';
  }
  fillOfficialMounts();
  document.getElementById('official-destination-filter')?.focus();
  return;
 }
 if(event.target.id==='official-topic-filter'){
  const value=event.target.value;
  if(value.startsWith('guide:')){officialPrefer='guide';officialGuide=value.slice(6);officialTopic='';}
  else{officialTopic=value;officialGuide='';}
  fillOfficialMounts();
  document.getElementById('official-topic-filter')?.focus();
  return;
 }
 if(event.target.id==='official-notice-filter'){officialNoticeTopic=event.target.value;fillOfficialMounts();document.getElementById('official-notice-filter')?.focus();}
});
document.addEventListener('click',event=>{
 const guide=event.target.closest('a[data-official-guide]');
 if(!guide)return;
 officialPrefer='guide';
 officialGuide=guide.dataset.officialGuide;
 officialTopic='';
 if(officialDestination&&!LiftOfficialSources.topicsForGuide(officialGuide).some(t=>LiftOfficialSources.topicMatchesDestination(t,officialDestination)))officialDestination='';
});

async function loadOfficialData(){
 try{
  const embeddedSources=typeof window!=='undefined'&&Array.isArray(window.LIFT_OFFICIAL_SOURCES)?window.LIFT_OFFICIAL_SOURCES:null;
  const embeddedNotices=typeof window!=='undefined'&&Array.isArray(window.LIFT_OFFICIAL_NOTICES)?window.LIFT_OFFICIAL_NOTICES:null;
  if(embeddedSources&&embeddedNotices){
   officialSourcesData=embeddedSources;
   officialNoticesData=embeddedNotices;
   officialLoadState='ready';
   fillOfficialMounts();
   return;
  }
  const responses=await Promise.all(officialPages.map(path=>fetch(path,{credentials:'same-origin'})));
  if(responses.some(r=>!r.ok))throw new Error('missing');
  const [sources,notices]=await Promise.all(responses.map(r=>r.json()));
  if(!Array.isArray(sources)||!Array.isArray(notices))throw new Error('invalid');
  officialSourcesData=sources;
  officialNoticesData=notices;
  officialLoadState='ready';
 }catch{
  officialLoadState='missing';
  officialSourcesData=null;
  officialNoticesData=null;
 }
 fillOfficialMounts();
}

loadOfficialData();
route();
