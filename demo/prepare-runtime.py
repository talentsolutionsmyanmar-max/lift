#!/usr/bin/env python3
"""Prepare a static-only demo from the pinned official npm package."""
import argparse,base64,hashlib,io,pathlib,tarfile,urllib.request
P=pathlib.Path
URL='https://registry.npmjs.org/@wllama/wllama/-/wllama-4.1.0.tgz'
INTEGRITY='xth8DsL5/pxqZXf48TiY7Y+kRz/mmpxe8DMwuxeid8Mbzj5NoymuLVk4NpAlHxg2R8eD3bcFJv/IIVqGlF8HxQ=='
FILES={'package/esm/index.js':'wllama.js','package/esm/wasm/wllama.wasm':'wllama.wasm','package/LICENCE':'LICENCE'}
parser=argparse.ArgumentParser();parser.add_argument('--target',type=P,default=P(__file__).parent/'burmese-helper'/'vendor');a=parser.parse_args()
with urllib.request.urlopen(URL,timeout=60) as r: data=r.read(20_000_001)
if len(data)>20_000_000 or base64.b64encode(hashlib.sha512(data).digest()).decode()!=INTEGRITY:raise SystemExit('npm package integrity mismatch')
a.target.mkdir(parents=True,exist_ok=True)
with tarfile.open(fileobj=io.BytesIO(data)) as t:
 for src,name in FILES.items():
  content=t.extractfile(src).read();out=a.target/name
  if out.exists() and out.read_bytes()!=content:raise SystemExit(f'refuse overwrite {out}')
  if not out.exists():out.write_bytes(content)
  print(name,hashlib.sha256(content).hexdigest())
