#!/usr/bin/env bash
# android-aab.yml bunu çalıştırır: web derlemesi → Capacitor → bundleRelease + assembleDebug → out/
set -euo pipefail
SDKM="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
yes | "$SDKM" --licenses > /dev/null || true

npm ci
rm -rf dist && npx vite build
npx cap sync android

# ortak upload key (varsa)
if [ -n "${KEYSTORE_BASE64:-}" ]; then
  echo "$KEYSTORE_BASE64" | base64 -d > "$RUNNER_TEMP/release.jks"
  export KEYSTORE_PATH="$RUNNER_TEMP/release.jks" KEYSTORE_PASSWORD="$UPLOAD_KEY_PASSWORD" KEY_ALIAS=upload KEY_PASSWORD="$UPLOAD_KEY_PASSWORD"
  echo "İmza: ortak upload key"
else
  echo "UYARI: UPLOAD_KEYSTORE_BASE64 yok, AAB imzasız"
fi

(cd android && chmod +x gradlew && ./gradlew --no-daemon --stacktrace bundleRelease assembleDebug)

VER=$(node -p "require('./package.json').version")
mkdir -p out
if [ -n "${KEYSTORE_PATH:-}" ]; then AAB="out/popeye-mega-$VER.aab"; else AAB="out/popeye-mega-$VER-imzasiz.aab"; fi
cp android/app/build/outputs/bundle/release/*.aab "$AAB"
cp android/app/build/outputs/apk/debug/*.apk "out/popeye-mega-$VER-test.apk"
M=android/app/build/outputs/mapping/release/mapping.txt
[ -f "$M" ] && cp "$M" "out/popeye-mega-$VER-mapping.txt"
unzip -l "$AAB" | grep -E "META-INF/.*\.(RSA|EC|DSA)" || echo "UYARI: AAB'de imza dosyası yok"
rm -f "$RUNNER_TEMP/release.jks"
ls -la out
