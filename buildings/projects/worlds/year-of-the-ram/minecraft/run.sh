#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
source ./env.sh
mkdir -p classes tmp/isolated-home
"$JAVAC" -proc:none -J-Djava.io.tmpdir="$PWD/tmp" -classpath "$CP" -sourcepath . -encoding UTF-8 -d classes "$1.java"
exec "$JAVA" -Djava.io.tmpdir="$PWD/tmp" -Duser.home="$PWD/tmp/isolated-home" -Djava.awt.headless=true -XX:ActiveProcessorCount=4 -Xmx2300m -classpath "$PWD/classes:$CP" "$@"
