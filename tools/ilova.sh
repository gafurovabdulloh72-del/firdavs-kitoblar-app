#!/usr/bin/env bash
# Saytni Flutter ilovasining ichiga ko'chiradi va pubspec.yaml ga ro'yxatini yozadi.
# Audio KO'CHIRILMAYDI (181 MB): u kerak bo'lganda saytdan olinadi yoki
# "Oflayn markazi" orqali saqlanadi. Shuning uchun apk ~12 MB bo'ladi.
set -euo pipefail
ASOS="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ASOS/ilova/assets/web"
rm -rf "$WEB"; mkdir -p "$WEB"
for f in index.html maxfiylik.html normativ.html manifest.webmanifest sw.js version.json ai-ui.js; do
  [ -f "$ASOS/$f" ] && cp "$ASOS/$f" "$WEB/"
done
for d in app kitob fonts icons brand; do
  [ -d "$ASOS/$d" ] && cp -r "$ASOS/$d" "$WEB/"
done
# pubspec.yaml: har bir papka alohida yoziladi — Flutter o'zi ichkariga kirmaydi
PAPKALAR=$( (echo "assets/web/"; cd "$WEB" && find . -type d | sed 's|^\./||' | grep -v '^\.$' | sed 's|^|assets/web/|' | sed 's|$|/|') | sort )
python3 - "$ASOS/ilova/pubspec.yaml" <<PY
import io,sys
p=sys.argv[1]; s=io.open(p,encoding="utf-8").read()
blok="flutter:\n  uses-material-design: true\n  assets:\n"+ "".join("    - %s\n"%x for x in """$PAPKALAR""".split())
i=s.index("flutter:\n  uses-material-design: true")
s=s[:i]+blok
io.open(p,"w",encoding="utf-8").write(s)
PY
echo "web: $(du -sh "$WEB" | cut -f1), fayl: $(find "$WEB" -type f | wc -l), papka: $(echo "$PAPKALAR" | wc -l)"
