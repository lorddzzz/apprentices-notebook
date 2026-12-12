#!/bin/bash
# Merge a reviewed art worker branch, resolve art-src/MASTERS.json by union on "file",
# upload the pack's masters, and verify each remote SHA-256 against the record.
# usage: art-merge.sh <branch-or-sha> <handoff-dir>
#   <handoff-dir> holds MANIFEST.md with lines: rclone copyto "<src>" "<r2:dest>"
# Run from the repository root on a clean main. Exits non-zero on any mismatch.
set -u
branch=${1:?branch or sha}; handoff=${2:?handoff dir}
root=$(git rev-parse --show-toplevel) || exit 1; cd "$root"
[ -z "$(git status --porcelain)" ] || { echo "working tree not clean"; exit 1; }
pre=$(git rev-parse HEAD)

if ! git merge --no-edit "$branch" </dev/null >/dev/null 2>&1; then
  other=$(git diff --name-only --diff-filter=U | grep -vx 'art-src/MASTERS.json')
  [ -n "$other" ] && { echo "CONFLICT outside MASTERS.json: $other"; git merge --abort; exit 1; }
  python3 .claude/skills/implement/union-masters.py >/dev/null || { git merge --abort; exit 1; }
  pnpm exec biome format --write art-src/MASTERS.json >/dev/null 2>&1
  git add art-src/MASTERS.json && git commit -q --no-edit </dev/null || exit 1
  echo "MASTERS.json unioned"
fi
pnpm exec biome format --write art-src >/dev/null 2>&1
git diff --quiet || { git add art-src; git commit -qm "chore: format art-src"; }

fail=0
if [ -f "$handoff/MANIFEST.md" ]; then
  grep '^rclone copyto' "$handoff/MANIFEST.md" | while read -r _ _ src dst; do
    src=${src//\"/}; dst=${dst//\"/}
    rclone copyto --s3-no-check-bucket "$src" "$dst" </dev/null 2>&1 | tail -1
  done
fi
# Verify every record added by this merge (not in main before it).
PRE=$pre python3 - <<'PY' || fail=1
import json, subprocess, hashlib, sys, os
def load(rev):
    out = subprocess.run(['git','show',f'{rev}:art-src/MASTERS.json'],capture_output=True,text=True)
    return json.loads(out.stdout)['masters'] if out.returncode==0 else []
before = {m['file'] for m in load(os.environ['PRE'])}
bad = 0
for m in load('HEAD'):
    if m['file'] in before: continue
    r = subprocess.run(['rclone','cat','--s3-no-check-bucket',m['archiveKey']],capture_output=True)
    ok = r.returncode==0 and hashlib.sha256(r.stdout).hexdigest()==m['sha256']
    print(('OK   ' if ok else 'FAIL ')+m['file']); bad += not ok
sys.exit(1 if bad else 0)
PY
pnpm art:check 2>&1 | tail -1
[ $fail -eq 0 ] && echo "art-merge: all masters verified" || { echo "art-merge: VERIFY FAILED"; exit 1; }
