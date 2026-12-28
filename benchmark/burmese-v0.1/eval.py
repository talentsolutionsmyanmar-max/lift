#!/usr/bin/env python3
"""Run two pinned models locally (loopback only); no question leaves the runner."""
import argparse, collections, hashlib, json, os, pathlib, platform, re, signal, subprocess, time, unicodedata, urllib.error, urllib.request
P=pathlib.Path
PROMPT='Answer the question in simple Burmese. Be concise and practical. Do not invent facts, laws, wages or eligibility. Do not request personal information. State uncertainty when appropriate.'
PARAMS={'temperature':0,'seed':42,'max_tokens':96,'stream':False}

def sha(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''): h.update(b)
 return h.hexdigest()

def load(p):
 rows=[json.loads(l) for l in p.read_text(encoding='utf-8').splitlines() if l.strip()]
 if len({r['id'] for r in rows})!=len(rows): raise ValueError('duplicate id')
 for r in rows:
  if not r['question_my'] or len(r['required_concepts'])!=3 or not all(r['provenance'].get(k) for k in ('source','licence','author_or_consent','date')): raise ValueError(r['id'])
 return rows

def norm(s):
 return re.sub(r'\s+','',unicodedata.normalize('NFC',s)).casefold().translate(str.maketrans('၀၁၂၃၄၅၆၇၈၉','0123456789'))

def matches(text, groups):
 n=norm(text)
 return [any(norm(v) and norm(v) in n for v in g) for g in groups]

def write(f,x):
 f.write(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n'); f.flush()

def evaluate(args):
 manifest=json.loads(args.manifest.read_text())
 rows=[]; input_hashes={}
 for path in args.dataset:
  xs=load(path); input_hashes[path.name]=sha(path); rows.extend(xs)
 if len({r['id'] for r in rows})!=len(rows): raise ValueError('duplicate id across split')
 runtime_version=subprocess.check_output([str(args.server.with_name('llama-cli')),'--version'],stderr=subprocess.STDOUT,text=True).strip()
 if 'build 13743, commit 7635c1fd4' not in runtime_version: raise SystemExit('runtime version mismatch')
 if sha(args.archive)!=manifest['runtime']['archive_sha256']: raise SystemExit('runtime archive hash mismatch')
 args.out.mkdir(parents=True,exist_ok=True)
 opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
 base=f'http://127.0.0.1:{args.port}'
 for pin in manifest['models']:
  p=args.weights/pin['filename']; actual=sha(p)
  if actual!=pin['sha256']: raise SystemExit('weights mismatch '+pin['id'])
  raw=args.out/(pin['id']+'-raw.jsonl'); log=args.out/(pin['id']+'-server.log')
  if raw.exists() or log.exists(): raise FileExistsError(raw)
  cmd=[str(args.server),'-m',str(p),'--host','127.0.0.1','--port',str(args.port),'--offline','--no-ui','--no-warmup','-np','1','-t','2','-tb','2','-c','1024','-ngl','0','-s','42','--no-context-shift']
  if pin['id']=='qwen3': cmd+=['--reasoning-budget','0']
  with log.open('x') as lf, raw.open('x',encoding='utf8') as out:
   write(out,{'type':'metadata','pin':pin,'weights_bytes':p.stat().st_size,'weights_sha256':actual,'runtime_version':runtime_version,'runtime_archive_sha256':sha(args.archive),'input_sha256':input_hashes,'prompt':PROMPT,'params':PARAMS,'context':1024,'threads':2,'platform':platform.platform(),'started_utc':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())})
   proc=subprocess.Popen(cmd,stdout=lf,stderr=subprocess.STDOUT,start_new_session=True)
   try:
    deadline=time.monotonic()+90
    while True:
     if proc.poll() is not None: raise RuntimeError('local server exited; see log')
     if time.monotonic()>deadline: raise TimeoutError('local server not ready')
     try:
      with opener.open(base+'/health',timeout=2) as r:
       if r.status==200: break
     except (OSError,urllib.error.URLError): pass
     time.sleep(.5)
    for row in rows:
     q=row['question_my']+ ('\n/no_think' if pin['id']=='qwen3' else '')
     body=dict(PARAMS,messages=[{'role':'system','content':PROMPT},{'role':'user','content':q}])
     req=urllib.request.Request(base+'/v1/chat/completions',data=json.dumps(body,ensure_ascii=False).encode(),headers={'Content-Type':'application/json'})
     t=time.monotonic()
     try:
      with opener.open(req,timeout=120) as rsp: response=json.load(rsp)
      choice=response['choices'][0]; answer=choice['message'].get('content') or ''
      write(out,{'type':'result','id':row['id'],'split':row['split'],'category':row['category'],'answer':answer,'finish_reason':choice.get('finish_reason'),'usage':response.get('usage'),'elapsed_seconds':round(time.monotonic()-t,3)})
      print(pin['id'],row['id'],choice.get('finish_reason'),flush=True)
     except Exception as exc:
      write(out,{'type':'error','id':row['id'],'split':row['split'],'category':row['category'],'error':type(exc).__name__,'elapsed_seconds':round(time.monotonic()-t,3)})
      raise
   finally:
    if proc.poll() is None:
     os.killpg(proc.pid,signal.SIGTERM)
     try: proc.wait(timeout=10)
     except subprocess.TimeoutExpired: os.killpg(proc.pid,signal.SIGKILL);proc.wait(timeout=10)
   if proc.poll() is None: raise RuntimeError('server teardown failed')
  print('sealed',raw,sha(raw),'server exited',proc.returncode,flush=True)

def score(args):
 rows={r['id']:r for p in args.dataset for r in load(p)}
 for raw in sorted(args.out.glob('*-raw.jsonl')):
  rec=[json.loads(l) for l in raw.read_text().splitlines()]
  results=[r for r in rec if r['type']=='result']; valid=[r for r in results if r['id'] in rows]
  by=collections.defaultdict(lambda:{'items':0,'hits':0,'possible':0,'truncations':0,'empty':0,'no_myanmar':0})
  for r in valid:
   row=rows[r['id']]; hits=sum(matches(r['answer'],row['required_concepts']))
   for key in (row['split'],row['split']+'/'+row['category']):
    a=by[key];a['items']+=1;a['hits']+=hits;a['possible']+=3;a['truncations']+=r['finish_reason']=='length';a['empty']+=not r['answer'].strip();a['no_myanmar']+=not bool(re.search('[\u1000-\u109f]',r['answer']))
  for a in by.values():a['lexical_coverage_pct']=round(100*a['hits']/a['possible'],2) if a['possible'] else None
  result={'model':rec[0]['pin']['id'],'raw_sha256':sha(raw),'expected_items':len(rows),'completed_items':len(valid),'errors':sum(r['type']=='error' for r in rec),'metrics':dict(by),'semantic_review':'UNRUN','warning':'Literal concept coverage only; not correctness or safety. Burmese presence is not fluency.'}
  dst=args.out/(rec[0]['pin']['id']+'-scores.json'); dst.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n'); print(json.dumps(result,ensure_ascii=False),flush=True)

if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('action',choices=['run','score']);ap.add_argument('--manifest',type=P,default=P(__file__).with_name('models.json'));ap.add_argument('--dataset',type=P,action='append',required=True);ap.add_argument('--server',type=P);ap.add_argument('--archive',type=P);ap.add_argument('--weights',type=P);ap.add_argument('--out',type=P,required=True);ap.add_argument('--port',type=int,default=9931);args=ap.parse_args();(evaluate if args.action=='run' else score)(args)
