import json,subprocess
def stage(n): return json.loads(subprocess.run(['git','show',f':{n}:art-src/MASTERS.json'],capture_output=True,text=True,check=True).stdout)
ours=stage(2); theirs=stage(3)
seen={m['file'] for m in ours['masters']}
for m in theirs['masters']:
    if m['file'] not in seen: ours['masters'].append(m); seen.add(m['file'])
open('art-src/MASTERS.json','w').write(json.dumps(ours,indent=2)+'\n')
print(len(ours['masters']))
