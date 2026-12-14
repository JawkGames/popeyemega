#!/usr/bin/env bash
# android-aab.yml bunu çalıştırır: web derlemesi → Capacitor → bundleRelease → (gizli anahtar varsa) imza.
set -euxo pipefail
SDKM="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
yes | "$SDKM" --licenses > /dev/null || true
"$SDKM" "platforms;android-37" "platform-tools" || "$SDKM" --list | grep -E "platforms;android-3" || true

npm ci
rm -rf dist && npx vite build
npx cap sync android

cd android
chmod +x gradlew
./gradlew --no-daemon --stacktrace bundleRelease
cd ..

VER=$(node -p "require('./package.json').version")
OUT="popeye-mega-$VER.aab"
cp android/app/build/outputs/bundle/release/app-release.aab "$OUT"
set +x
if [ -n "${KS_B64:-}" ]; then
  echo "$KS_B64" | base64 -d > upload.jks
  jarsigner -sigalg SHA256withRSA -digestalg SHA-256 -keystore upload.jks -storepass "$KS_PASS" "$OUT" "$KS_ALIAS"
  jarsigner -verify "$OUT"
  rm upload.jks
else
  mv "$OUT" "popeye-mega-$VER-imzasiz.aab"; OUT="popeye-mega-$VER-imzasiz.aab"
fi
echo "OUT=$OUT" >> "$GITHUB_ENV"
