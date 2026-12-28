// Донастраивает Android-проект после `npx cap add android`:
// id приложения AdMob, иконка и заставка «Беглых блоков», название на ru/en/tr,
// портретная ориентация, номер версии.
// Свой id AdMob возьмите в AdMob: Приложения → Настройки приложения → «Идентификатор приложения».
// Пока стоит ТЕСТОВЫЙ id Google — с ним реклама тестовая и денег не приносит.
const fs = require('fs');
const path = require('path');
const ADMOB_APP_ID = process.env.ADMOB_APP_ID || 'ca-app-pub-3940256099942544~3347511713';
const VERSION_CODE = parseInt(process.env.VERSION_CODE || '1', 10);
const VERSION_NAME = process.env.VERSION_NAME || '1.0.0';
const RES = 'android/app/src/main/res';

// 1) AdMob id + портрет
const man = 'android/app/src/main/AndroidManifest.xml';
let m = fs.readFileSync(man, 'utf8');
if (!m.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  m = m.replace(/<application([^>]*)>/, '<application$1>\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />');
}
if (!m.includes('android:screenOrientation')) {
  m = m.replace(/<activity\b/, '<activity\n            android:screenOrientation="portrait"');
}
fs.writeFileSync(man, m);

// 2) Строки: id AdMob и название по языкам
const str = RES + '/values/strings.xml';
let s = fs.readFileSync(str, 'utf8');
if (!s.includes('admob_app_id')) s = s.replace('</resources>', '    <string name="admob_app_id">' + ADMOB_APP_ID + '</string>\n</resources>');
else s = s.replace(/<string name="admob_app_id">[^<]*<\/string>/, '<string name="admob_app_id">' + ADMOB_APP_ID + '</string>');
fs.writeFileSync(str, s);
const names = { 'values-ru': 'Беглые блоки', 'values-tr': 'Kaçak Bloklar' };
for (const dir in names) {
  fs.mkdirSync(path.join(RES, dir), { recursive: true });
  fs.writeFileSync(path.join(RES, dir, 'strings.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_name">' + names[dir] + '</string>\n    <string name="title_activity_main">' + names[dir] + '</string>\n</resources>\n');
}

// 3) Иконки: заменяем стандартную иконку Capacitor на свою
const own = path.join(__dirname, 'res');
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const a = path.join(src, f), b = path.join(dst, f);
    if (fs.statSync(a).isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}
copyDir(own, RES);
fs.mkdirSync(RES + '/mipmap-anydpi-v26', { recursive: true });
const adaptive = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n    <monochrome android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n';
fs.writeFileSync(RES + '/mipmap-anydpi-v26/ic_launcher.xml', adaptive);
fs.writeFileSync(RES + '/mipmap-anydpi-v26/ic_launcher_round.xml', adaptive);

// 4) Заставка: мятный фон и маскот вместо логотипа Capacitor
for (const d of fs.readdirSync(RES)) {
  if (!d.startsWith('drawable')) continue;
  const f = path.join(RES, d, 'splash.png');
  if (fs.existsSync(f)) fs.unlinkSync(f);
}
fs.mkdirSync(RES + '/drawable', { recursive: true });
fs.writeFileSync(RES + '/drawable/splash.xml',
  '<?xml version="1.0" encoding="utf-8"?>\n<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n    <item><color android:color="#24c9ad"/></item>\n    <item android:width="160dp" android:height="160dp" android:gravity="center" android:drawable="@drawable/splash_logo"/>\n</layer-list>\n');

// Заставка Android 12+: мятный фон вокруг иконки
const styles = RES + '/values/styles.xml';
let st = fs.readFileSync(styles, 'utf8');
if (!st.includes('windowSplashScreenBackground')) {
  st = st.replace(/(<style name="AppTheme.NoActionBarLaunch"[^>]*>)/, '$1\n        <item name="windowSplashScreenBackground">#24c9ad</item>');
  fs.writeFileSync(styles, st);
}

// 5) Версия
const gradle = 'android/app/build.gradle';
let g = fs.readFileSync(gradle, 'utf8');
g = g.replace(/versionCode\s+\d+/, 'versionCode ' + VERSION_CODE).replace(/versionName\s+"[^"]*"/, 'versionName "' + VERSION_NAME + '"');
fs.writeFileSync(gradle, g);

console.log('AdMob app id:', ADMOB_APP_ID, '| version', VERSION_CODE, VERSION_NAME);
