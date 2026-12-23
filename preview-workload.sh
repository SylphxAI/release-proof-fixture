#!/bin/sh
# Portable, credential-free guest witness. Bind disk readback to this TEST preview.
set -eu
umask 077
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
printf '%s\n' "$1" "$2" > "$work/identity"
sha256sum "$work/identity" | cut -d' ' -f1
