#!/usr/bin/env bash
# Собирает игру: архив для Яндекс Игр, веб-версию и файлы для Android.
# Запуск: bash tools/build.sh   (из папки strelki)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/game"; DIST="$ROOT/dist"
rm -rf "$DIST"; mkdir -p "$DIST/yandex" "$DIST/web"
copy() { cp -r "$SRC/index.html" "$SRC/style.css" "$SRC/js" "$SRC/fonts" "$1/"; }
# 1) Яндекс Игры: подключаем SDK по относительному пути /sdk.js (так требует документация)
copy "$DIST/yandex"
sed -i 's#<!--YANDEX_SDK-->#<script src="/sdk.js"></script>#' "$DIST/yandex/index.html"
( cd "$DIST/yandex" && rm -f ../strelki-yandex.zip && zip -qr ../strelki-yandex.zip . )
# 2) Обычная веб-версия (без SDK) — для проверки в браузере
copy "$DIST/web"
sed -i 's#<!--YANDEX_SDK-->##' "$DIST/web/index.html"
echo "Готово:"; ls -la "$DIST"
