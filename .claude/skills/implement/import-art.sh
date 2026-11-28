#!/bin/bash
# usage: import-art.sh <branch> <mbox> <masters-dir>
set -u
cd /Users/olivera/Repos/apprentices-notebook
git worktree add .claude/worktrees/imp-$1 -b art/$1 main >/dev/null 2>&1
cd .claude/worktrees/imp-$1
git am --3way $2 >/dev/null 2>&1
n=0
while git status | grep -q 'am session'; do
  git diff --name-only --diff-filter=U | grep -qx 'art-src/MASTERS.json' && python3 /Users/olivera/Repos/apprentices-notebook/.claude/skills/implement/union-masters.py >/dev/null
  other=$(git diff --name-only --diff-filter=U | grep -v MASTERS.json); [ -n "$other" ] && { echo "OTHER CONFLICT $other"; exit 1; }
  pnpm exec biome format --write art-src/MASTERS.json >/dev/null 2>&1
  git add art-src/MASTERS.json; GIT_EDITOR=true git am --continue >/dev/null 2>&1
done
echo commits: $(git rev-list --count main..HEAD); echo masters-in-git: $(git ls-files | grep -c '\.master\.')
python3 - "$3" <<'P'
import json,hashlib,subprocess,os,sys,glob
d=json.load(open('art-src/MASTERS.json'))['masters']
md=sys.argv[1]; n=bad=0
for m in d:
    k=m['archiveKey']
    if subprocess.run(['rclone','lsf','--s3-no-check-bucket',k],capture_output=True,text=True).stdout.strip(): continue
    parts=k.split('apprentices-notebook-art/')[1].replace('.master.png','').split('/')
    cands=[f'{md}/{parts[0]}-{parts[-1]}.png',f'{md}/{parts[-1]}.png']+glob.glob(f'{md}/**/{parts[-1]}.png',recursive=True)
    src=next((c for c in cands if os.path.exists(c) and hashlib.sha256(open(c,'rb').read()).hexdigest()==m['sha256']),None)
    if not src: print('NO MATCH',k); bad+=1; continue
    subprocess.run(['rclone','copyto','--s3-no-check-bucket',src,k],check=True); n+=1
print('uploaded',n,'unmatched',bad)
P
pnpm art:check 2>&1 | tail -1
