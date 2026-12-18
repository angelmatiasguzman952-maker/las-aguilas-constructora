#!/usr/bin/env bash
# Comprime los cuadros PNG del render (1920x1080, 24 fps, 240 cuadros) para la portada.
# Los ultimos 0.5 s se funden con el primer cuadro para que el bucle no se note.
# Uso: bash blender/video.sh <carpeta de cuadros>   (desde la raiz del proyecto)
set -euo pipefail
C="$1"; T=$(mktemp -d); MASTER="$T/master.mkv"
ffmpeg -y -loglevel error -framerate 24 -i "$C/%04d.png" -loop 1 -framerate 24 -t 0.5 -i "$C/0001.png" \
  -filter_complex "[0][1]xfade=transition=fade:duration=0.5:offset=9.5,format=yuv444p" -c:v libx264 -qp 0 -preset ultrafast "$MASTER"
M="crop=1440:1080:400:0,scale=960:720:flags=lanczos"   # celular: el edificio en 4:3
x264=(-c:v libx264 -preset veryslow -tune film -pix_fmt yuv420p -movflags +faststart -an)
vp9=(-c:v libvpx-vp9 -b:v 0 -row-mt 1 -deadline good -cpu-used 1 -pix_fmt yuv420p -an)
ffmpeg -y -loglevel error -i "$MASTER" "${x264[@]}" -crf 21 v/escritorio.mp4
ffmpeg -y -loglevel error -i "$MASTER" "${vp9[@]}" -crf 33 v/escritorio.webm
ffmpeg -y -loglevel error -i "$MASTER" -vf "$M" "${x264[@]}" -crf 22 v/movil.mp4
ffmpeg -y -loglevel error -i "$MASTER" -vf "$M" "${vp9[@]}" -crf 34 v/movil.webm
ffmpeg -y -loglevel error -i "$C/0230.png" -q:v 3 v/portada.jpg
ffmpeg -y -loglevel error -i "$C/0230.png" -vf "crop=1920:1008:0:36,scale=1200:630:flags=lanczos" -q:v 3 img/portada.jpg
rm -rf "$T"; ls -l v img/portada.jpg
