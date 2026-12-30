#!/usr/bin/env node
// Refresh Lift's public, static Exa source data. Node 20+, no dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DAY = 86400000;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const MYANMAR = /[\u1000-\u109F\uA9E0-\uA9FF\uAA60-\uAA7F]/u;
const NON_LATIN = /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u;
// Lift's user-facing copy avoids these words. Original source text is never rewritten into new advice.
const AVOID = /\b(?:un)?safe(?:ty|ly|r|st)?\b|\b(?:il)?legal(?:ly|ity)?\b|\b(?:un)?verif(?:y|ied|ies|ying|ication|iable)\w*|\bscam\w*/i;

export const COUNTRY_PRIORITY = {
  thailand: 1,
  malaysia: 2,
  myanmar: 3,
  singapore: 4,
  japan: 5,
  korea: 6,
  uae: 7,
  saudi: 7,
  qatar: 7,
  kuwait: 7,
  oman: 7,
  bahrain: 7
};

export const DEFAULT_SPEND_LIMITS = { dailyLimit: 18, cumulativeLimit: 2450 };

export const COUNTRY_HOST = {
  thailand: /(?:^|\.)(?:go\.th|or\.th)$/i,
  malaysia: /(?:^|\.)gov\.my$/i,
  singapore: /(?:^|\.)gov\.sg$/i,
  japan: /(?:^|\.)go\.jp$/i,
  korea: /(?:^|\.)(?:go\.kr|or\.kr)$/i,
  uae: /(?:^|\.)(?:gov\.ae|u\.ae)$/i,
  saudi: /(?:^|\.)gov\.sa$/i,
  qatar: /(?:^|\.)gov\.qa$/i,
  kuwait: /(?:^|\.)gov\.kw$/i,
  oman: /(?:^|\.)gov\.om$/i,
  bahrain: /(?:^|\.)gov\.bh$/i,
  myanmar: /(?:^|\.)gov\.mm$/i
};

export function countryPublisher(host, country) {
  const re = COUNTRY_HOST[country];
  return Boolean(re && re.test(String(host || '').replace(/^www\./i, '')));
}

export const COUNTRY_MENTION = {
  thailand: /thailand|\bthai\b|bangkok|chiang mai|ranong|mae sot|samut|pathum|nonthaburi|ထိုင်း|ประเทศไทย|ไทย/iu,
  malaysia: /malaysia|\bkuala lumpur\b|selangor|johor|sabah|sarawak|penang|klang|မလေးရှား/iu,
  singapore: /singapore|singaporean|s[’']pore|စင်္ကာပူ/iu,
  japan: /japan|\bjapanese\b|tokyo|osaka|ဂျပန်/iu,
  korea: /korea|\bkorean\b|seoul|\beps\b|ကိုရီးယား/iu,
  uae: /united arab emirates|\buae\b|\bdubai\b|abu dhabi/iu,
  saudi: /saudi|riyadh|\bksa\b/iu,
  qatar: /qatar|doha/iu,
  kuwait: /kuwait/iu,
  oman: /\boman\b|muscat/iu,
  bahrain: /bahrain|manama/iu,
  myanmar: /myanmar|burm|မြန်မာ|พม่า|เมียน/iu
};

const SEARCH_CONTENTS = { highlights: true, text: true };

export function publisherLabel(domains, key) {
  const value = domains[key];
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && typeof value.name === 'string') return value.name;
  return key;
}

export function publisherKind(domains, key) {
  const value = domains[key];
  return value && typeof value === 'object' && value.kind === 'ngo' ? 'ngo' : 'official';
}

export function utcDay(date) {
  return new Date(date).toISOString().slice(0, 10);
}

export function spendSnapshot(ledger, extra, limits, now = new Date()) {
  const day = utcDay(now);
  const daily = Number(ledger?.days?.[day] || 0) + extra;
  const cumulative = Number(ledger?.cumulative || 0) + extra;
  return {
    day,
    daily,
    cumulative,
    dailyLimit: limits.dailyLimit,
    cumulativeLimit: limits.cumulativeLimit,
    dailyExceeded: daily > limits.dailyLimit,
    cumulativeExceeded: cumulative > limits.cumulativeLimit
  };
}

export function persistSpend(spendPath, ledger, limits, stats, now = new Date()) {
  const spent = Number(stats?.costDollars) || 0;
  const calls = Number(stats?.calls) || 0;
  if (spent <= 0 && calls <= 0) return ledger;
  const next = applySpend(ledger, spent, now);
  next.dailyLimit = limits.dailyLimit;
  next.cumulativeLimit = limits.cumulativeLimit;
  next.runs = [...(next.runs || []), {
    at: now.toISOString(),
    costDollars: spent,
    calls,
    stoppedReason: stats?.stoppedReason || null
  }].slice(-14);
  fs.mkdirSync(path.dirname(spendPath), { recursive: true });
  fs.writeFileSync(spendPath, JSON.stringify(next, null, 2) + '\n');
  return next;
}

export function topicCountries(topic) {
  if (Array.isArray(topic?.countries) && topic.countries.length) return topic.countries;
  return topic?.country ? [topic.country] : [];
}

export function applySpend(ledger, cost, now = new Date()) {
  const day = utcDay(now);
  const next = {
    version: 1,
    dailyLimit: ledger?.dailyLimit ?? DEFAULT_SPEND_LIMITS.dailyLimit,
    cumulativeLimit: ledger?.cumulativeLimit ?? DEFAULT_SPEND_LIMITS.cumulativeLimit,
    cumulative: Number(ledger?.cumulative || 0) + cost,
    days: { ...(ledger?.days || {}) },
    runs: Array.isArray(ledger?.runs) ? ledger.runs.slice(-13) : []
  };
  next.days[day] = Number(next.days[day] || 0) + cost;
  const keepAfter = new Date(now.getTime() - 14 * DAY).toISOString().slice(0, 10);
  for (const key of Object.keys(next.days)) {
    if (key < keepAfter) delete next.days[key];
  }
  return next;
}

export function excerptFromResult(item, max = 280) {
  const highlights = Array.isArray(item.highlights) ? item.highlights.filter(Boolean).join(' ') : '';
  const text = typeof item.text === 'string' ? item.text : '';
  const raw = decodeText(highlights || text);
  if (!raw) return null;
  const clipped = raw.length > max ? raw.slice(0, max).replace(/\s+\S*$/, '') + '…' : raw;
  if (AVOID.test(clipped)) return null;
  return clipped;
}

function logSpend(stats, limits, now, reason) {
  const daily = Number(stats.dailySpend || 0);
  const cumulative = Number(stats.cumulativeSpend || 0);
  console.log(`Exa spend this run: ${Number(stats.costDollars).toFixed(6)}. Daily (UTC ${utcDay(now)}): ${daily.toFixed(6)} of ${limits.dailyLimit}. Cumulative: ${cumulative.toFixed(6)} of ${limits.cumulativeLimit}.`);
  if (reason === 'daily-spend-limit') console.log('Daily Exa spend limit exceeded; stopping remaining searches.');
  if (reason === 'cumulative-spend-limit') console.log('Cumulative Exa spend limit exceeded; stopping remaining searches.');
}

export function officialDomain(raw, domains) {
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.username || u.password || u.port) return null;
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  return Object.keys(domains)
    .sort((a, b) => b.length - a.length)
    .find(d => host === d || host.endsWith('.' + d)) || null;
}

export function normalizeUrl(raw) {
  const u = new URL(raw);
  u.hash = '';
  u.hostname = u.hostname.toLowerCase().replace(/\.$/, '');
  // Official publishers are reached over HTTPS.
  if (u.protocol === 'http:') u.protocol = 'https:';
  for (const k of [...u.searchParams.keys()]) {
    if (/^(utm_.+|fbclid|gclid)$/i.test(k)) u.searchParams.delete(k);
  }
  return u.href;
}

function dedupeKey(raw) {
  const u = new URL(raw);
  let p = u.pathname;
  try { p = decodeURIComponent(p); } catch {}
  return u.hostname.replace(/^www\./, '') + p.replace(/\/+$/, '') + u.search;
}

function decodeText(s) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—' };
  return String(s ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(x[0-9a-f]+|\d+);/gi, (all, n) => {
      const code = n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : parseInt(n, 10);
      try { return String.fromCodePoint(code); } catch { return ' '; }
    })
    .replace(/&(amp|lt|gt|quot|apos|nbsp|ndash|mdash);/gi, (_, n) => named[n.toLowerCase()])
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decoded(s) {
  try { return decodeURIComponent(s); } catch { return s; }
}

export function displayTitle(original, publisher, label) {
  const title = decodeText(original)
    .replace(/\s+(?:\||[–—-])\s+(?:Ministry Of Information|Ministry of Labour|Ministry of Foreign Affairs|IOM(?: Myanmar| Thailand)?|International Labour Organi[sz]ation|THAILAND\.GO\.TH)\s*$/iu, '')
    .trim();
  if (!title || /^[\p{N}\p{P}\s]+$/u.test(title) || /^(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?\s+\d{4}$/iu.test(title) || NON_LATIN.test(title) || MYANMAR.test(title) || AVOID.test(title) ||
      /%[0-9a-f]{2}/i.test(title) || /^(untitled|new \d+|home|homeen|individual|form|thailand|basic|think|ocpb web|myanmar|natlex|strengthening)$/i.test(title) || /[{}]/.test(title)) {
    return { title: label + ' — ' + publisher, titleIsDescriptive: true };
  }
  const short = title.length > 220 ? title.slice(0, 217).replace(/\s+\S*$/, '') + '…' : title;
  return { title: short, titleIsDescriptive: false };
}

export function topicPriority(topic) {
  if (Number.isInteger(topic?.priority)) return topic.priority;
  return COUNTRY_PRIORITY[topic?.country] ?? 9;
}

export function buildJobs(config, now = new Date()) {
  const jobs = [];
  const domainsFor = group => {
    const list = config.domainGroups[group];
    if (!Array.isArray(list) || !list.length) throw new Error('Unknown or empty domain group: ' + group);
    for (const d of list) if (!Object.hasOwn(config.officialDomains, d)) throw new Error('Domain is not on the official allowlist: ' + d);
    return list;
  };
  const ids = new Set();
  for (const t of config.topics) {
    if (!t.id || ids.has(t.id)) throw new Error('Missing or duplicate topic id: ' + t.id);
    if (!t.country || !COUNTRY_PRIORITY[t.country]) throw new Error('Topic is missing a destination country: ' + t.id);
    ids.add(t.id);
    const priority = topicPriority(t);
    for (const entry of [...t.queries, ...(t.extraQueries || [])]) {
      const query = typeof entry === 'string' ? entry : entry.query;
      const domains = domainsFor(typeof entry === 'string' ? t.domainGroup : entry.domainGroup);
      jobs.push({ kind: 'source', topic: t.id, country: t.country, priority, query, domains, body: {
        query, type: 'auto', numResults: config.search.numResults,
        includeDomains: domains, contents: SEARCH_CONTENTS
      }});
    }
  }
  const start = new Date(now.getTime() - config.notices.days * DAY).toISOString();
  for (const n of config.notices.queries) {
    if (!ids.has(n.topic)) throw new Error('Unknown notice topic: ' + n.topic);
    const topic = config.topics.find(t => t.id === n.topic);
    const domains = domainsFor(n.domainGroup);
    jobs.push({ kind: 'notice', topic: n.topic, country: topic.country, priority: topicPriority(topic), query: n.query, domains, body: {
      query: n.query, type: 'auto', numResults: config.search.numResults,
      includeDomains: domains, startPublishedDate: start,
      endPublishedDate: now.toISOString(), contents: SEARCH_CONTENTS
    }});
  }
  if (!jobs.length) throw new Error('No queries configured');
  jobs.sort((a, b) => a.priority - b.priority || (a.kind === b.kind ? 0 : a.kind === 'source' ? -1 : 1));
  if (!Number.isInteger(config.search.maxCalls) || config.search.maxCalls < 1) {
    throw new Error('search.maxCalls must be a positive integer');
  }
  if (jobs.length > config.search.maxCalls) jobs.length = config.search.maxCalls;
  for (const t of config.topics) if (t.match) new RegExp(t.match, 'iu');
  return jobs;
}

export function generateFiles(config, batches, now = new Date()) {
  const topics = new Map(config.topics.map(t => [t.id, t]));
  const dropped = [];
  const sourceCandidates = new Map(config.topics.map(t => [t.id, []]));
  const noticeCandidates = [];
  const seen = new Map();
  const excluded = new Set((config.excludedUrls || []).map(u => dedupeKey(normalizeUrl(u))));
  const start = now.getTime() - config.notices.days * DAY;

  // Merge query rankings round-robin so one query does not fill a whole topic.
  const maxResults = Math.max(0, ...batches.map(b => b.results.length));
  for (let rank = 0; rank < maxResults; rank++) {
    for (const batch of batches) {
      const item = batch.results[rank];
      if (!item) continue;
      const { job } = batch;
      const topic = topics.get(job.topic);
      const drop = reason => dropped.push({ kind: job.kind, topic: job.topic, url: typeof item.url === 'string' ? item.url : null, reason });
      const publisherKey = officialDomain(item.url, Object.fromEntries(job.domains.map(d => [d, true])));
      if (!publisherKey || !officialDomain(item.url, config.officialDomains)) { drop('unofficial-or-invalid-domain'); continue; }
      const url = normalizeUrl(item.url);
      const key = dedupeKey(url);
      if (excluded.has(key)) { drop('manually-excluded'); continue; }
      if (/[?&](?:layout=edit|action=edit|replytocom=)|\/(?:wp-login|wp-admin|feed|tag|author)(?:\/|$)/i.test(url)) { drop('non-content-page'); continue; }
      const original = decodeText(item.title);
      const highlights = Array.isArray(item.highlights) ? item.highlights.join('\n') : '';
      const text = typeof item.text === 'string' ? item.text : '';
      const primary = original + '\n' + decoded(url).replace(/[-_/]+/g, ' ');
      const evidence = primary + '\n' + highlights + '\n' + text;
      if (/\b(?:job vacancies|vacancy announcement|apply for this job|job openings|we are hiring)\b/i.test(original)) { drop('job-listing'); continue; }
      if (config.excludeTitle && new RegExp(config.excludeTitle, 'iu').test(original)) { drop('low-relevance'); continue; }

      let publishedDate = null;
      if (item.publishedDate) {
        const time = Date.parse(item.publishedDate);
        if (Number.isFinite(time)) publishedDate = new Date(time).toISOString();
      }
      let relevance = 0;
      if (job.kind === 'source') {
        if (topic.match) {
          const re = new RegExp(topic.match, 'iu');
          if (re.test(primary)) relevance += 5;
          else {
            // PDF titles are often generic; allow a topic match in the opening excerpt only for such results.
            const generic = !original || original.length < 22 || NON_LATIN.test(original);
            const global = new RegExp(topic.match, 'giu');
            const hits = [...highlights.matchAll(global)].length;
            if (re.test(highlights) && generic && hits >= 2 && topic.allowExcerptMatch !== false) relevance += 1;
            else { drop('low-relevance'); continue; }
          }
        }
        const regional = /myanmar|burm|thailand|malaysia|singapore|japan|korea|emirates|\buae\b|saudi|qatar|kuwait|\boman\b|bahrain|dubai|kuala lumpur|specified skilled|technical intern|\beps\b|မြန်မာ|ไทย|เมียน|พม่า|\.go\.th|\.gov\.mm|\.gov\.my|\.gov\.sg|\.go\.jp|\.go\.kr|\.gov\.ae|\.gov\.sa|\.gov\.qa|\.gov\.kw|\.gov\.om|\.gov\.bh|bot\.or\.th|qiwa\.sa/iu;
        if (!regional.test(evidence + '\n' + new URL(url).hostname)) { drop('different-region'); continue; }
        const destRe = COUNTRY_MENTION[topic.country];
        if (destRe && destRe.test(primary)) relevance += 1;
        if (/myanmar|burm|မြန်မာ|เมียน|พม่า/iu.test(primary)) relevance += 1;
        if (/(?:^|\.)(?:go\.th|gov\.mm|or\.th|gov\.my|gov\.sg|go\.jp|go\.kr|gov\.ae|gov\.sa|gov\.qa|gov\.kw|gov\.om|gov\.bh)$/.test(new URL(url).hostname)) relevance += 0.5;
        if (/china\.iom\.int|\/(?:zh|jp|ja|fr|kh|km|la|lo|ru|es|ar|de)\//iu.test(url)) { drop('different-language-or-region'); continue; }
        if (publishedDate && Date.parse(publishedDate) < now.getTime() - 5 * 365 * DAY) relevance -= 2;
        if (publishedDate && Date.parse(publishedDate) > now.getTime() - 365 * DAY) relevance += 1;
        if (/(?:pdf)$/i.test(new URL(url).pathname) && /consular list|diplomatic and consular list/i.test(original)) relevance -= 3;
      } else {
        if (!publishedDate) { drop('notice-undated'); continue; }
        const time = Date.parse(publishedDate);
        if (time < start || time > now.getTime()) { drop('notice-outside-window'); continue; }
        const noticeText = original + '\n' + highlights;
        const host = new URL(url).hostname;
        const isMyanmarHost = host.endsWith('.gov.mm');
        const myanmarMention = /myanmar|burm|မြန်မာ|พม่า|เมียน/iu;
        const migration = /migrant|migrat|foreign workers?|foreign labou?r|overseas workers?|overseas employment|work.?permit|e.?workpermit|owic|passport|certificate of identity|\bpj\b|\bci\b|visa|immigra|remit|traffick|refugee|repatri|consul|embassy|แรงงานต่างด้าว|คนต่างด้าว|ใบอนุญาตทำงาน|แรงงานเมียนมา|แรงงานพม่า|ผู้ประกันตน|ပါ?စပို့|နိုင်ငံကူးလက်မှတ်|ပင်လယ်ရပ်ခြား|အလုပ်သမား|ပြည်ပ/iu;
        const generalNotice = topic.noticeAudience === 'general';
        if (!generalNotice) {
          if (!migration.test(noticeText)) { drop('notice-not-relevant'); continue; }
          if (!migration.test(primary) && [...highlights.matchAll(new RegExp(migration.source,'giu'))].length < 2) { drop('notice-not-relevant'); continue; }
        }

        if (config.notices.excludeTitle && new RegExp(config.notices.excludeTitle, 'iu').test(original)) { drop('notice-not-actionable'); continue; }
        const destRe = COUNTRY_MENTION[topic.country];
        let otherDestination = false;
        for (const [id, re] of Object.entries(COUNTRY_MENTION)) {
          if (id === topic.country || id === 'myanmar') continue;
          if (re.test(original) && destRe && !destRe.test(original) && !myanmarMention.test(original)) {
            otherDestination = true;
            break;
          }
        }
        if (otherDestination) { drop('different-region'); continue; }
        const actionable = /announc|notice|notif|extend|extension|extend|renew|register|registra|deadline|require|rule|regulation|resolution|approv|measures|apply|application|service|assistance|support|rights|protection|warning|procedure|minimum wage|social security|health insurance|hotline|repatri|return|vaccin|outbreak|ประกาศ|แจ้ง|เตือน|ขยาย|ต่ออายุ|อนุญาต|ลงทะเบียน|สิทธิ|ค่าจ้าง|แจ้งเตือน|มาตรการ|บริการ|ช่วยเหลือ|ကြေညာ|အသိပေး|သတိပေး|လျှောက်|သက်တမ်း|ထုတ်ပေး|ပေးပို့|ခွင့်/iu;
        if (!actionable.test(noticeText)) { drop('notice-not-actionable'); continue; }
        let relevant=false;
        if(generalNotice){
          relevant=myanmarMention.test(primary) || (destRe && destRe.test(noticeText)) || countryPublisher(host, topic.country);
        }else if(topic.country==='myanmar'){
          relevant=myanmarMention.test(primary) || /nationwide public|passport renewal|owic|နိုင်ငံကူးလက်မှတ်|ပင်လယ်ရပ်ခြား|overseas worker|overseas employment|remit/iu.test(primary);
        }else if(isMyanmarHost){
          relevant=(destRe && destRe.test(noticeText)) || /nationwide public|passport renewal|owic|နိုင်ငံကူးလက်မှတ်|ပင်လယ်ရပ်ခြား|overseas worker|overseas employment|remit/iu.test(primary);
        }else{
          relevant=myanmarMention.test(noticeText) ||
            (destRe && destRe.test(primary) && migration.test(noticeText)) ||
            /migrant workers?|migrants?|foreign workers?|foreign labou?r|work.?permits?|e.?workpermit|แรงงานต่างด้าว|คนต่างด้าว|ใบอนุญาตทำงาน/iu.test(primary);
        }
        if(!relevant){drop('notice-not-relevant');continue;}
        if (topic.match) {
          const re = new RegExp(topic.match, 'iu');
          if (!re.test(noticeText)) { drop('notice-topic-mismatch'); continue; }
        }
      }

      const scope = job.kind === 'source' ? 'source:' + job.topic : 'notice';
      const seenKey = scope + ':' + key;
      if (seen.has(seenKey)) { drop('duplicate'); continue; }
      seen.set(seenKey, true);
      const title = displayTitle(original, publisherLabel(config.officialDomains, publisherKey), topic.label);
      const excerpt = excerptFromResult(item);
      const kind = publisherKind(config.officialDomains, publisherKey);
      const record = {
        topic: job.topic,
        title: title.title,
        url,
        domain: new URL(url).hostname,
        publishedDate,
        fetchedAt: batch.fetchedAt,
        query: job.query,
        country: topic.country,
        ...(topicCountries(topic).length > 1 ? { countries: topicCountries(topic) } : {}),
        ...(kind === 'ngo' ? { kind: 'ngo' } : {}),
        ...(excerpt ? { excerpt } : {}),
        ...(title.titleIsDescriptive ? { titleIsDescriptive: true } : {})
      };
      Object.defineProperty(record, '_rank', { configurable: true, value: relevance * 0.4 - rank * 0.45 - (title.titleIsDescriptive ? 2.5 : 0) });
      Object.defineProperty(record, '_titleKey', { configurable: true, value: title.titleIsDescriptive && job.kind !== 'notice' ? '' : original.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() });
      const preferred = job.kind === 'source' ? (topic.preferred || []).find(p => dedupeKey(normalizeUrl(p.url)) === key) : null;
      if (preferred) {
        record.title = preferred.title;
        delete record.titleIsDescriptive;
        Object.defineProperty(record, '_rank', { value: 100 });
        Object.defineProperty(record, '_titleKey', { value: preferred.title.toLowerCase() });
      }
      if (job.kind === 'source') sourceCandidates.get(job.topic).push(record);
      else noticeCandidates.push(record);
    }
  }

  const sources = [];
  for (const t of config.topics) {
    const list = sourceCandidates.get(t.id);
    const ranked = [...list].sort((a, b) => b._rank - a._rank);
    const titles = new Set();
    const publisherCounts = new Map();
    let kept = 0;
    for (const item of ranked) {
      const titleKey = item._titleKey;
      if (titleKey && titles.has(titleKey)) {
        dropped.push({ kind: 'source', topic: item.topic, url: item.url, reason: 'duplicate-title' });
        continue;
      }
      // Avoid filling a topic with repeated generic labels for the same publisher.
      const descriptiveKey = item.titleIsDescriptive ? officialDomain(item.url, config.officialDomains).split('.').slice(-3).join('.') : null;
      if (descriptiveKey && (publisherCounts.get(descriptiveKey) || 0) >= 2) {
        dropped.push({ kind: 'source', topic: item.topic, url: item.url, reason: 'similar-untitled-limit' });
        continue;
      }
      if (kept >= config.search.maxPerTopic) {
        dropped.push({ kind: 'source', topic: item.topic, url: item.url, reason: 'topic-limit' });
        continue;
      }
      if (titleKey) titles.add(titleKey);
      if (descriptiveKey) publisherCounts.set(descriptiveKey, (publisherCounts.get(descriptiveKey) || 0) + 1);
      sources.push(item);
      kept++;
    }
  }
  noticeCandidates.sort((a, b) => Date.parse(b.publishedDate) - Date.parse(a.publishedDate));
  const noticeTitles = new Set();
  for (let i = 0; i < noticeCandidates.length; i++) {
    const n = noticeCandidates[i];
    if (n._titleKey && noticeTitles.has(n._titleKey)) {
      dropped.push({ kind: 'notice', topic: n.topic, url: n.url, reason: 'duplicate-title' });
      noticeCandidates.splice(i--, 1);
    } else if (n._titleKey) noticeTitles.add(n._titleKey);
  }
  const notices = noticeCandidates.slice(0, config.search.maxNotices);
  for (const x of noticeCandidates.slice(config.search.maxNotices)) {
    dropped.push({ kind: 'notice', topic: x.topic, url: x.url, reason: 'notice-limit' });
  }
  return { sources, notices, dropped };
}

export async function refresh(config, options = {}) {
  const now = options.now || new Date();
  const jobs = buildJobs(config, now);
  const fetchImpl = options.fetch || globalThis.fetch;
  const wait = options.wait || sleep;
  const apiKey = options.apiKey;
  if (!options.replay && !apiKey) throw new Error('EXA_API_KEY is required');
  const limits = options.spendLimits || {
    dailyLimit: config.search.dailySpendLimit ?? DEFAULT_SPEND_LIMITS.dailyLimit,
    cumulativeLimit: config.search.cumulativeSpendLimit ?? DEFAULT_SPEND_LIMITS.cumulativeLimit
  };
  const ledger = options.spendLedger || { cumulative: 0, days: {} };
  const estimate = config.search.costEstimatePerCall ?? 0.007;
  const stats = { calls: 0, costDollars: 0, unknownCostCalls: 0, plannedCalls: jobs.length, stoppedReason: null, inFlight: 0 };
  const opening = spendSnapshot(ledger, 0, limits, now);
  stats.dailySpend = opening.daily;
  stats.cumulativeSpend = opening.cumulative;
  if (opening.dailyExceeded) stats.stoppedReason = 'daily-spend-limit';
  else if (opening.cumulativeExceeded) stats.stoppedReason = 'cumulative-spend-limit';
  const batches = new Array(jobs.length);
  let next = 0;
  let fatal = null;

  function reserveCall() {
    if (stats.stoppedReason) return false;
    const reserved = stats.costDollars + stats.inFlight * estimate + estimate;
    const projected = spendSnapshot(ledger, reserved, limits, now);
    if (projected.dailyExceeded) { stats.stoppedReason = 'daily-spend-limit'; return false; }
    if (projected.cumulativeExceeded) { stats.stoppedReason = 'cumulative-spend-limit'; return false; }
    stats.inFlight++;
    return true;
  }

  async function run(job) {
    if (options.replay) {
      const key = job.kind + '\n' + job.topic + '\n' + job.query;
      const saved = options.replay.get(key);
      if (!saved) throw new Error('No recorded response for ' + job.topic + ': ' + job.query);
      return saved;
    }
    for (let attempt = 0; attempt <= config.search.retries; attempt++) {
      if (fatal) throw fatal;
      if (!reserveCall()) return null;
      if (stats.calls >= config.search.maxCalls) { stats.inFlight--; throw new Error('Exa call limit reached'); }
      stats.calls++;
      let response;
      let data;
      let retryable = false;
      let failure = '';
      try {
        response = await fetchImpl('https://api.exa.ai/search', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': apiKey },
          body: JSON.stringify(job.body),
          signal: AbortSignal.timeout(45000),
          redirect: 'error'
        });
        data = await response.json().catch(() => null);
        if (!response.ok) {
          failure = 'HTTP ' + response.status;
          retryable = response.status === 429 || response.status >= 500;
        } else if (!data || !Array.isArray(data.results)) {
          failure = 'invalid response';
        }
      } catch {
        failure = 'network error or timeout';
        retryable = true;
      }
      const cost = data?.costDollars?.total;
      if (typeof cost === 'number' && Number.isFinite(cost)) {
        stats.costDollars += cost;
      } else if (!response || response.ok) {
        stats.unknownCostCalls++;
        stats.costDollars += estimate;
      }
      stats.inFlight = Math.max(0, stats.inFlight - 1);
      stats.dailySpend = opening.daily + stats.costDollars;
      stats.cumulativeSpend = opening.cumulative + stats.costDollars;
      const after = spendSnapshot(ledger, stats.costDollars, limits, now);
      if (after.dailyExceeded) stats.stoppedReason = 'daily-spend-limit';
      else if (after.cumulativeExceeded) stats.stoppedReason = 'cumulative-spend-limit';

      const fetchedAt = new Date().toISOString();
      if (options.record) await options.record({ kind: job.kind, endpoint: '/search', topic: job.topic, body: job.body,
        fetchedAt, status: response?.status ?? null, costDollars: typeof cost === 'number' ? cost : null, response: response?.ok ? data : null });

      if (!failure) return { job, results: data.results, fetchedAt };
      const error = new Error('Exa request failed for ' + job.topic + ' (' + failure + ')');
      if (response && [401, 402, 403].includes(response.status)) { fatal = error; throw error; }
      if (!retryable || attempt === config.search.retries) throw error;
      const retryAfter = Number(response?.headers?.get('retry-after'));
      await wait(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 15000) : 1000 * 2 ** attempt);
    }
    throw new Error('Unreachable');
  }

  async function worker() {
    while (!fatal && !stats.stoppedReason && next < jobs.length) {
      const i = next++;
      try { batches[i] = await run(jobs[i]); }
      catch (e) { fatal ||= e; }
    }
  }
  if (!stats.stoppedReason) {
    const concurrency = Math.max(1, Math.min(8, config.search.concurrency || 4));
    await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, worker));
  }
  if (fatal) { fatal.stats = stats; throw fatal; }
  const completed = batches.filter(Boolean);
  if (stats.stoppedReason && completed.length < jobs.length) {
    return { sources: [], notices: [], dropped: [], stats, incomplete: true };
  }
  return { ...generateFiles(config, completed, now), stats };
}

function readExisting(file) {
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function fingerprint(records) {
  return JSON.stringify((Array.isArray(records) ? records : []).map(r => [
    r.topic, r.title, r.url, r.domain, r.publishedDate || '', r.titleIsDescriptive ? 1 : 0,
    r.excerpt || '', r.kind || '', r.country || '', Array.isArray(r.countries) ? r.countries.join(',') : ''
  ]));
}

export function hasMeaningfulChange(previousSources, nextSources, previousNotices, nextNotices) {
  return fingerprint(previousSources) !== fingerprint(nextSources) || fingerprint(previousNotices) !== fingerprint(nextNotices);
}

export function writeOutputs(outDir, result, config, allowEmpty = false) {
  const sourceFile = path.join(outDir, 'official-sources.json');
  const noticeFile = path.join(outDir, 'notices-baseline.json');
  const previous = readExisting(sourceFile);
  if (!result.sources.length) throw new Error('No official sources returned; existing files were kept');
  if (!result.notices.length && !allowEmpty && readExisting(noticeFile).length) {
    throw new Error('No notices returned; existing files were kept. Review or rerun with --allow-empty');
  }
  const empty = config.topics.filter(t => !result.sources.some(s => s.topic === t.id)).map(t => t.id);
  const lost = empty.filter(id => previous.some(s => s.topic === id));
  if (lost.length && !allowEmpty) throw new Error('Previously populated topics became empty: ' + lost.join(', ') + '. Existing files were kept.');

  fs.mkdirSync(outDir, { recursive: true });
  const suffix = '.' + process.pid + '.tmp';
  const files = [[sourceFile, result.sources], [noticeFile, result.notices]];
  const backups = new Map(files.map(([f]) => [f, fs.existsSync(f) ? fs.readFileSync(f) : null]));
  try {
    for (const [f, value] of files) fs.writeFileSync(f + suffix, JSON.stringify(value, null, 2) + '\n');
    for (const [f] of files) fs.renameSync(f + suffix, f);
  } catch (e) {
    for (const [f, old] of backups) {
      if (old) fs.writeFileSync(f, old);
      else fs.rmSync(f, { force: true });
    }
    throw e;
  } finally {
    for (const [f] of files) fs.rmSync(f + suffix, { force: true });
  }
  return empty;
}

function parseArgs(args) {
  const out = {};
  const values = new Set(['--config', '--out-dir', '--record', '--replay', '--report']);
  const flags = new Set(['--dry-run', '--allow-empty', '--help']);
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (flags.has(a)) out[a.slice(2)] = true;
    else if (values.has(a)) {
      if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error('Missing value for ' + a);
      out[a.slice(2)] = args[++i];
    } else throw new Error('Unknown argument: ' + a);
  }
  return out;
}

export async function main(args = process.argv.slice(2)) {
  const opts = parseArgs(args);
  if (opts.help) {
    console.log('Usage: node scripts/refresh-sources.mjs [--config topics.json] [--out-dir directory] [--dry-run] [--allow-empty]\nRequires EXA_API_KEY. Research options: --record file.jsonl, --replay file.jsonl, --report file.json.');
    return;
  }
  const candidates = [path.join(root, 'topics.json'), path.join(root, 'scripts', 'topics.json'), path.join(root, 'data', 'exa', 'topics.json')];
  const configPath = opts.config ? path.resolve(opts.config) : candidates.find(p => fs.existsSync(p));
  if (!configPath) throw new Error('topics.json not found; pass --config');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const servingLift = fs.existsSync(path.join(root, 'dist', 'index.html')) && fs.existsSync(path.join(root, 'vercel.json'));
  const outDir = opts['out-dir'] ? path.resolve(opts['out-dir']) : (servingLift ? path.join(root, 'dist', 'data') : root);
  const jobs = buildJobs(config);
  if (opts['dry-run']) {
    console.log(JSON.stringify({
      topics: config.topics.length,
      plannedCalls: jobs.length,
      maxCalls: config.search.maxCalls,
      dailySpendLimit: config.search.dailySpendLimit ?? DEFAULT_SPEND_LIMITS.dailyLimit,
      cumulativeSpendLimit: config.search.cumulativeSpendLimit ?? DEFAULT_SPEND_LIMITS.cumulativeLimit,
      configPath,
      outDir
    }, null, 2));
    return;
  }
  let replay;
  if (opts.replay) {
    replay = new Map();
    for (const line of fs.readFileSync(path.resolve(opts.replay), 'utf8').split('\n').filter(Boolean)) {
      const r = JSON.parse(line);
      if (r.status >= 200 && r.status < 300 && r.topic && Array.isArray(r.response?.results)) {
        const job = jobs.find(j => j.kind === r.kind && j.topic === r.topic && j.query === r.body.query);
        if (job) replay.set(job.kind + '\n' + job.topic + '\n' + job.query, { job, results: r.response.results, fetchedAt: r.fetchedAt });
      }
    }
  }
  if (opts.record) fs.mkdirSync(path.dirname(path.resolve(opts.record)), { recursive: true });
  const spendPath = path.join(root, 'data', 'exa', 'exa-spend.json');
  const limits = {
    dailyLimit: config.search.dailySpendLimit ?? DEFAULT_SPEND_LIMITS.dailyLimit,
    cumulativeLimit: config.search.cumulativeSpendLimit ?? DEFAULT_SPEND_LIMITS.cumulativeLimit
  };
  const ledger = fs.existsSync(spendPath) ? JSON.parse(fs.readFileSync(spendPath, 'utf8')) : { version: 1, cumulative: 0, days: {}, runs: [] };
  let result;
  try {
    result = await refresh(config, {
      apiKey: process.env.EXA_API_KEY,
      replay,
      spendLedger: ledger,
      spendLimits: limits,
      record: opts.record ? async r => fs.appendFileSync(path.resolve(opts.record), JSON.stringify(r) + '\n') : undefined
    });
  } catch (error) {
    const stats = error.stats || { costDollars: 0, calls: 0, dailySpend: 0, cumulativeSpend: 0 };
    persistSpend(spendPath, ledger, limits, stats);
    logSpend(stats, limits, new Date(), stats.stoppedReason);
    throw error;
  }
  persistSpend(spendPath, ledger, limits, result.stats);
  logSpend(result.stats, limits, new Date(), result.stats.stoppedReason);
  try {
    if (result.incomplete) {
      console.log('Budget limit reached before all searches finished; keeping previous source files.');
      return;
    }
    const empty = writeOutputs(outDir, result, config, Boolean(opts['allow-empty']));
    if (empty.length) console.warn('Topics without official results: ' + empty.join(', '));
  } finally {
    if (opts.report) fs.writeFileSync(path.resolve(opts.report), JSON.stringify({ stats: result.stats, sources: result.sources.length, notices: result.notices.length, dropped: result.dropped }, null, 2) + '\n');
    console.log(JSON.stringify({ ...result.stats, costDollars: Number(result.stats.costDollars.toFixed(6)), sources: result.sources.length, notices: result.notices.length, dropped: result.dropped.length }));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
