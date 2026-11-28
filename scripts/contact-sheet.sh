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
# 한 장이 너무 커지지 않게 120장씩 나눈다(contact-1.png, contact-2.png …)
rm -f $OUT/contact*.png
ls $OUT/png/*.png | split -l 120 - $OUT/.page-
i=1
for list in $OUT/.page-*; do
  montage $(cat $list) -tile 10x -geometry 200x200+6+6 -background '#F3EEF8' $OUT/contact-$i.png
  echo $OUT/contact-$i.png; i=$((i + 1))
done
rm -f $OUT/.page-*
