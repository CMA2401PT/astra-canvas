#!/usr/bin/env bash
# 只向作品的 out 目录写入。游戏目录只提供 26.3 的类和离线依赖。
set -euo pipefail
if [[ $# -lt 2 || $# -gt 3 ]]; then
  echo "用法　run.sh build|verify|check 地图.schem [存档目录名]" >&2
  exit 2
fi

src="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$src/../../../../../.." && pwd)"
source "$src/../../../year-of-the-ram/minecraft/env.sh"
schem="$(cd "$(dirname "$2")" && pwd)/$(basename "$2")"
name="${3:-FirstLight}"
atlas="${ATLAS:-$root/../FirstLight/Visit/atlas.json}"
if [[ ! "$name" =~ ^[A-Za-z0-9_-]+$ ]]; then
  echo "请给出单层存档目录名" >&2
  exit 2
fi

out="$root/out/daybreak/java"
mkdir -p "$out/tmp/home"
export TMPDIR="$out/tmp"
work="$(mktemp -d "$TMPDIR/$name.XXXXXX")"
python3 "$src/navigation.py" "$GAME" "$atlas" "$work" "${LANDING:-mast}"
cd "$out"
"$JAVAC" -proc:none -J-Djava.io.tmpdir="$TMPDIR" -J-Duser.home="$TMPDIR/home" \
  -classpath "$CP" -sourcepath "$src" -encoding UTF-8 -d "$work/classes" "$src/FirstLight.java" \
  "$src/../../../year-of-the-ram/minecraft/BookMetrics.java"
exec "$JAVA" -Djava.io.tmpdir="$TMPDIR" -Duser.home="$TMPDIR/home" \
  -Djava.awt.headless=true -XX:ActiveProcessorCount=3 -Xmx1536m \
  -classpath "$work/classes:$CP" FirstLight "$1" "$schem" "$name" "$work"
