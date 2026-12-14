#!/bin/sh
# Add a music track to a silent promo video. Writes a NEW file; the silent video stays unchanged.
#   add-music.sh <video.mp4> <track.mp3> <out.mp4>
# Trims the track to the video length, normalizes loudness for social apps,
# fades in, and fades out over the last 2 s. The video stream is copied, not re-encoded.
set -eu
[ $# -eq 3 ] || { echo "usage: $0 <video.mp4> <track.mp3> <out.mp4>" >&2; exit 1; }
[ "$1" != "$3" ] || { echo "out must differ from the input video" >&2; exit 1; }
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1")
fo=$(echo "$d - 2" | bc)
ffmpeg -y -loglevel error -i "$1" -i "$2" -map 0:v -map 1:a -c:v copy \
  -af "atrim=0:$d,loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=in:d=0.5,afade=t=out:st=$fo:d=2" \
  -c:a aac -b:a 160k -t "$d" -movflags +faststart "$3"
echo "$3 ${d}s"
