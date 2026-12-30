#!/usr/bin/env python3
"""Acquire only the public pinned weights/runtime. No API key or hosted inference."""
import argparse,base64,hashlib,json,pathlib,tarfile,urllib.request
P=pathlib.Path

def download(url,path,sha,cap):
 if path.exists():
  if hashlib.file_digest(path.open('rb'),'sha256').hexdigest()==sha: return
  raise ValueError('existing path mismatches; remove or relocate it yourself: '+str(path))
 tmp=path.with_suffix(path.suffix+'.part')
 h=hashlib.sha256();n=0
 try:
  with urllib.request.urlopen(url,timeout=120) as r,tmp.open('xb') as w:
   for b in iter(lambda:r.read(1024*1024),b''):
    n+=len(b)
    if n>cap: raise ValueError('size cap exceeded')
    h.update(b);w.write(b)
  if h.hexdigest()!=sha: raise ValueError('SHA mismatch')
  tmp.rename(path)
 except Exception:
  if tmp.exists():tmp.unlink() # only own partial artifact
  raise
 print(path,n,sha,flush=True)

def main():
 ap=argparse.ArgumentParser();ap.add_argument('directory',type=P);a=ap.parse_args();d=a.directory.resolve();d.mkdir(parents=True,exist_ok=True);(d/'weights').mkdir(exist_ok=True);(d/'runtime').mkdir(exist_ok=True)
 m=json.loads(P(__file__).with_name('models.json').read_text());r=m['runtime'];archive=d/'runtime'/r['archive'];download(r['url'],archive,r['archive_sha256'],30_000_000)
 if not (d/'runtime'/'llama-b13743').exists():
  with tarfile.open(archive) as t:t.extractall(d/'runtime',filter='data')
 for model in m['models']:
  url='https://huggingface.co/'+model['repo']+'/resolve/'+model['revision']+'/'+model['filename']
  download(url,d/'weights'/model['filename'],model['sha256'],800_000_000)
if __name__=='__main__':main()
