#!/usr/bin/env sh
set -eu
HERE=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
: "${EXPO_PUBLIC_TOOLSHUB_URL:?Set the deployed HTTPS website URL first}"
case "$EXPO_PUBLIC_TOOLSHUB_URL" in https://*) ;; *) echo 'HTTPS required'; exit 1;; esac
TARGET="$HERE/toolsinreach-app"
[ ! -e "$TARGET" ] || { echo 'Target exists; not overwriting'; exit 1; }
npx create-expo-app@latest "$TARGET" --template blank
cp "$HERE/App.js" "$TARGET/App.js"
cp "$HERE/../public/assets/icon-512.png" "$TARGET/assets/icon.png"
cd "$TARGET"
npx expo install react-native-webview
printf 'EXPO_PUBLIC_TOOLSHUB_URL=%s\n' "$EXPO_PUBLIC_TOOLSHUB_URL" > .env
printf '%s\n' 'Run npx expo start to test. Configure app identifiers, signing and store policies before building.'
