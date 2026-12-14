#!/usr/bin/env bash
# Gera app/catalogo-jogos.apk sem Gradle, com as ferramentas do Android SDK (roda no GitHub Actions).
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
BT="$SDK/build-tools/$(ls "$SDK/build-tools" | sort -V | tail -1)"
PLAT="$(ls -d "$SDK"/platforms/android-* | sort -V | tail -1)/android.jar"
VC="${VERSION_CODE:-1}"
echo "build-tools: $BT"; echo "platform: $PLAT"; echo "versionCode: $VC"
rm -rf build && mkdir -p build/gen build/classes build/dex
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$PLAT" --manifest AndroidManifest.xml --java build/gen \
  --min-sdk-version 21 --target-sdk-version 34 --version-code "$VC" --version-name "1.$VC" build/res.zip
javac --release 8 -classpath "$PLAT" -d build/classes $(find src build/gen -name '*.java')
"$BT/d8" --lib "$PLAT" --min-api 21 --output build/dex $(find build/classes -name '*.class')
cp build/base.apk build/unsigned.apk
(cd build/dex && zip -q -j ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
mkdir -p ../app
"$BT/apksigner" sign --ks release.keystore --ks-key-alias catalogo --ks-pass pass:catalogo-jogos \
  --key-pass pass:catalogo-jogos --out ../app/catalogo-jogos.apk build/aligned.apk
"$BT/apksigner" verify ../app/catalogo-jogos.apk
ls -l ../app/catalogo-jogos.apk
