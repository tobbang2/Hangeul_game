#!/bin/sh
# 그림 확인용 이미지: 컬러 원본 + 자동 생성 선화를 한 장에 모은다.
set -e
OUT=generated/sheet; mkdir -p $OUT/png
for f in src/assets/art/words/*.svg src/assets/art/dog.svg; do
  n=$(basename $f .svg); rsvg-convert -w 300 -b white $f -o $OUT/png/$n.png
done
for f in generated/lineart/*.svg; do
  n=$(basename $f .svg); rsvg-convert -w 300 -b white $f -o $OUT/png/$n-line.png
done
montage $OUT/png/*.png -tile 6x -geometry 300x300+8+8 -background '#F3EEF8' $OUT/contact.png
echo $OUT/contact.png
