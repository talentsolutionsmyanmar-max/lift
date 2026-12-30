#!/usr/bin/env python3
import pathlib,subprocess,sys
if len(sys.argv)!=2: raise SystemExit('usage: reproduce.py NEW_OUTPUT_DIRECTORY')
base=pathlib.Path(__file__).resolve().parent; d=pathlib.Path(sys.argv[1]).resolve();d.mkdir(parents=True,exist_ok=False)
assets=d/'assets';out=d/'results';py=sys.executable
subprocess.run([py,str(base/'acquire.py'),str(assets)],check=True)
common=['--dataset',str(base/'data/public.jsonl'),'--dataset',str(base/'data/heldout.jsonl'),'--out',str(out)]
subprocess.run([py,str(base/'eval.py'),'run',*common,'--server',str(assets/'runtime/llama-b13743/llama-server'),'--archive',str(assets/'runtime/llama-b13743-bin-ubuntu-x64.tar.gz'),'--weights',str(assets/'weights')],check=True)
subprocess.run([py,str(base/'eval.py'),'score',*common],check=True)
