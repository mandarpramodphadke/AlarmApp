#!/usr/bin/env bash
# Creates your Google Play UPLOAD KEY and android/keystore.properties (both stay on your computer).
#
#   scripts/create-upload-key.sh [path/to/upload-key.jks]
#
# Default key location: one folder ABOVE the repository (../brainalarm-upload.jks), so it can
# never be committed by accident. Needs `keytool`, which comes with any JDK / Android Studio
# (on Windows use Git Bash, or Android Studio: Build > Generate Signed App Bundle).
#
# BACK UP the .jks file and the password (e.g. in a password manager). With Play App Signing,
# Google holds the key that signs the app for users; this upload key only proves uploads come
# from you. If you lose it, Play support can reset it, but that takes time.
set -euo pipefail

repo="$(cd "$(dirname "$0")/.." && pwd)"
keystore="${1:-$repo/../brainalarm-upload.jks}"
keystore="$(cd "$(dirname "$keystore")" && pwd)/$(basename "$keystore")"
props="$repo/android/keystore.properties"
alias_name="upload"

command -v keytool >/dev/null || { echo "keytool not found: install a JDK (17+) or Android Studio." >&2; exit 1; }
case "$keystore" in
  "$repo"/*) echo "Refusing to create the key inside the repository: $keystore" >&2; exit 1 ;;
esac
[ -e "$keystore" ] && { echo "$keystore already exists; not overwriting it." >&2; exit 1; }

read -rp "Your name or developer name for the certificate (e.g. Jane Doe): " cn
read -rp "Two-letter country code (e.g. US, GB, IN): " country
while :; do
  read -rsp "Choose a keystore password (at least 8 characters): " pw; echo
  read -rsp "Repeat the password: " pw2; echo
  [ "$pw" = "$pw2" ] && [ "${#pw}" -ge 8 ] && break
  echo "Passwords differ or are too short; try again."
done

# PKCS12 keystores use one password for the store and the key.
UPLOAD_PW="$pw" keytool -genkeypair -v \
  -keystore "$keystore" -storetype PKCS12 -alias "$alias_name" \
  -keyalg RSA -keysize 4096 -validity 10000 \
  -dname "CN=${cn//,/\\,}, C=${country}" \
  -storepass:env UPLOAD_PW -keypass:env UPLOAD_PW

umask 077
cat > "$props" <<EOF
# Upload key for Google Play. This file is ignored by git: never commit it.
storeFile=$keystore
storePassword=$pw
keyAlias=$alias_name
keyPassword=$pw
EOF

echo
echo "Created: $keystore"
echo "Wrote:   $props (git-ignored)"
echo
echo "Upload certificate fingerprint (Play Console shows the same one under App integrity):"
UPLOAD_PW="$pw" keytool -list -v -keystore "$keystore" -alias "$alias_name" -storepass:env UPLOAD_PW \
  | grep -E "SHA256:" || true
echo
echo "Next: cd android && ./gradlew bundleRelease"
echo "      -> android/app/build/outputs/bundle/release/app-release.aab (upload this to Play)"
echo
echo "For the GitHub Actions workflow, add these repository secrets:"
echo "  UPLOAD_KEYSTORE_BASE64   output of: base64 < \"$keystore\" | tr -d '\\n'"
echo "  UPLOAD_KEYSTORE_PASSWORD the password you just chose"
echo "  UPLOAD_KEY_ALIAS         $alias_name"
