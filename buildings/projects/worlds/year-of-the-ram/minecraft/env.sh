#!/usr/bin/env bash
set -eu
MINE="${MINE:-$HOME/Library/Application Support/minecraft}"
GAME="$MINE/versions/26.3/26.3.jar"
JHOME="${JHOME:-$MINE/runtime/java-runtime-epsilon/mac-os-arm64/java-runtime-epsilon/jre.bundle/Contents/Home}"
JAVA="$JHOME/bin/java"
JAVAC="$JHOME/bin/javac"
if ! test -r "$GAME" || ! test -x "$JAVA" || ! test -x "$JAVAC"; then
  echo 'Set MINE to your Minecraft directory and JHOME to a Java 25 JDK.' >&2
  exit 1
fi
export MINE
CP="$GAME:$(python3 - <<'PY'
import json,os,pathlib
base=pathlib.Path(os.environ['MINE'])
j=json.load(open(base/'versions/26.3/26.3.json'))
jars=[]
for e in j['libraries']:
 path=e['downloads'].get('artifact',{}).get('path')
 if path and (base/'libraries'/path).is_file() and '-natives-' not in path:
  jars.append(str(base/'libraries'/path))
print(':'.join(jars))
PY
)"
export CP
