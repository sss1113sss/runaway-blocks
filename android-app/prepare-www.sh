#!/usr/bin/env bash
# Копирует игру из ../game в www/ для Android: без SDK Яндекса и без кнопки рейтинга
# (рейтинг работает только на Яндекс Играх). Сама игра в ../game не меняется.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; SRC="$HERE/../game"
rm -rf "$HERE/www"; mkdir -p "$HERE/www"
cp -r "$SRC/index.html" "$SRC/style.css" "$SRC/js" "$SRC/fonts" "$HERE/www/"
sed -i "s|<!--YANDEX_SDK-->|<style>#btnTop{display:none!important}</style>|" "$HERE/www/index.html"
grep -q 'btnTop{display:none' "$HERE/www/index.html" || { echo "Не нашёл метку <!--YANDEX_SDK--> в index.html"; exit 1; }
echo "www готово"
# Свои рекламные блоки AdMob (из секретов GitHub или переменных окружения).
# Без них остаются тестовые блоки Google: реклама показывается, но денег не приносит.
if [ -n "${ADMOB_INTERSTITIAL:-}" ] && [ -n "${ADMOB_REWARDED:-}" ]; then
  P="$HERE/www/js/platform.js"
  sed -i "s|ca-app-pub-3940256099942544/1033173712|$ADMOB_INTERSTITIAL|; s|ca-app-pub-3940256099942544/5224354917|$ADMOB_REWARDED|; s|testing: true|testing: false|" "$P"
  grep -q "$ADMOB_REWARDED" "$P" && grep -q "testing: false" "$P" || { echo "Не удалось вписать id AdMob в platform.js"; exit 1; }
  echo "AdMob: свои блоки, тестовый режим выключен"
else
  echo "AdMob: тестовые блоки Google (секреты ADMOB_INTERSTITIAL и ADMOB_REWARDED не заданы)"
fi
