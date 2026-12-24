#!/bin/sh
# מערבב קריינות מעל מוזיקה, כשהמוזיקה יורדת קצת בזמן דיבור.  sh tools/mix.sh music.wav voice.mp3 out.wav
set -e
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1")
ffmpeg -y -loglevel error -i "$1" -i "$2" -filter_complex "[1]aresample=44100,aformat=channel_layouts=mono,pan=stereo|c0=c0|c1=c0,apad=whole_dur=$D,asplit[v][k];[0]volume=0.8[m];[m][k]sidechaincompress=threshold=0.06:ratio=2.4:attack=12:release=180[d];[d][v]amix=inputs=2:normalize=0,alimiter=limit=0.8,volume=0.82,atrim=0:$D[o]" -map "[o]" "$3"
