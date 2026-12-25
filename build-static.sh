#!/bin/sh
# Prépare le ZIP à extraire sur un hébergement mutualisé.
set -eu

PROJECT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$PROJECT_DIR"

for tool in node npm zip; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    printf 'Erreur : %s doit être installé sur cet ordinateur.\n' "$tool" >&2
    exit 1
  fi
done

if [ ! -d node_modules ]; then
  printf '\nInstallation des dépendances…\n'
  npm ci
fi

printf '\nVérification du projet…\n'
npm run typecheck
printf '\nConstruction du site statique…\n'
npm run build

for file in out/index.html out/.htaccess; do
  if [ ! -f "$file" ]; then
    printf 'Erreur : export incomplet, %s est absent.\n' "$file" >&2
    exit 1
  fi
done

# Le contenu de out/ est placé directement à la racine du ZIP,
# y compris les fichiers cachés. Aucun ancien fichier du ZIP n’est conservé.
: > out/.nojekyll
mkdir -p build
ARCHIVE="$PROJECT_DIR/build/the-christmas-thread-static.zip"
ZIP_TEMP=$(mktemp -d "$PROJECT_DIR/build/.static-zip.XXXXXX")
trap 'rm -rf "$ZIP_TEMP"' EXIT
trap 'exit 1' HUP INT TERM
(
  cd out
  zip -rq "$ZIP_TEMP/site.zip" .
)
mv -f "$ZIP_TEMP/site.zip" "$ARCHIVE"

printf '\nZIP prêt : %s\n' "$ARCHIVE"
printf 'Dépose ce ZIP sur ton serveur mutualisé et extrais-le dans la racine du domaine (souvent public_html).\n'
printf 'index.html et .htaccess doivent se retrouver directement dans ce dossier.\n'
