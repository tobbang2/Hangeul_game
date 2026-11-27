#!/bin/sh
# 확인용 시트: art-src/sheet.sh 이름 id1 id2 ... → generated/sheet/이름.png (낱말 표기 라벨 포함)
set -e
NAME=$1; shift
OUT=generated/sheet; mkdir -p $OUT/png
files=""
for id in "$@"; do
  rsvg-convert -w 220 -b white src/assets/art/words/$id.svg -o $OUT/png/$id.png
  files="$files $OUT/png/$id.png"
done
montage -label '%t' $files -tile 6x -geometry 220x220+6+6 -pointsize 14 -background '#F3EEF8' $OUT/$NAME.png
echo $OUT/$NAME.png
