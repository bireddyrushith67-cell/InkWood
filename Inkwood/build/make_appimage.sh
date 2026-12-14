#!/bin/sh
# Build dist/Inkwood-x86_64.AppImage from the local server and web resources.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
DIST="$ROOT/dist"
APPDIR="$ROOT/build/AppDir"
RUNTIME="${INKWOOD_RUNTIME:-/tmp/opencode/appimage/runtime-x86_64}"
OUT="$DIST/Inkwood-x86_64.AppImage"

if [ ! -x "$RUNTIME" ]; then
  echo "Fetching the AppImage type-2 runtime…"
  mkdir -p "$(dirname "$RUNTIME")"
  curl -fsSL -o "$RUNTIME" \
    https://github.com/AppImage/type2-runtime/releases/download/continuous/runtime-x86_64
  chmod +x "$RUNTIME"
fi

if [ ! -x "$ROOT/build/inkwood-server" ]; then
  echo "Building the Inkwood server…"
  rustc -O --edition 2021 "$ROOT/src/server/inkwood-server.rs" -o "$ROOT/build/inkwood-server"
fi

echo "Assembling AppDir…"
rm -rf "$APPDIR"
mkdir -p \
  "$APPDIR/usr/bin" \
  "$APPDIR/usr/share/inkwood" \
  "$APPDIR/usr/share/applications" \
  "$APPDIR/usr/share/icons/hicolor/512x512/apps" \
  "$APPDIR/usr/share/icons/hicolor/256x256/apps" \
  "$APPDIR/usr/share/icons/hicolor/128x128/apps" \
  "$APPDIR/usr/share/icons/hicolor/64x64/apps" \
  "$APPDIR/usr/share/icons/hicolor/scalable/apps"

# Server binary (strip a copy so the development build stays intact)
strip -o "$APPDIR/usr/bin/inkwood-server" "$ROOT/build/inkwood-server"
chmod 755 "$APPDIR/usr/bin/inkwood-server"

# Web app and first-run library
cp -a "$ROOT/resources/web" "$APPDIR/usr/share/inkwood/web"
cp -a "$ROOT/resources/seed" "$APPDIR/usr/share/inkwood/seed"

# Icons
cp "$ROOT/resources/web/icons/inkwood-512.png" "$APPDIR/inkwood.png"
cp "$ROOT/resources/web/icons/inkwood-512.png" "$APPDIR/.DirIcon"
cp "$ROOT/resources/web/icons/inkwood-512.png" "$APPDIR/usr/share/icons/hicolor/512x512/apps/inkwood.png"
cp "$ROOT/resources/web/icons/inkwood-256.png" "$APPDIR/usr/share/icons/hicolor/256x256/apps/inkwood.png"
cp "$ROOT/resources/web/icons/inkwood-128.png" "$APPDIR/usr/share/icons/hicolor/128x128/apps/inkwood.png"
cp "$ROOT/resources/web/icons/inkwood-64.png" "$APPDIR/usr/share/icons/hicolor/64x64/apps/inkwood.png"
cp "$ROOT/resources/web/icon.svg" "$APPDIR/usr/share/icons/hicolor/scalable/apps/inkwood.svg"

cat > "$APPDIR/usr/bin/inkwood" <<'WRAPPER'
#!/bin/sh
# Launch the Inkwood server that ships inside this AppImage.
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
APPDIR=$(CDPATH= cd -- "$HERE/../.." && pwd)
exec "$HERE/inkwood-server" --resources "$APPDIR/usr/share/inkwood" "$@"
WRAPPER
chmod 755 "$APPDIR/usr/bin/inkwood"

cat > "$APPDIR/AppRun" <<'APPRUN'
#!/bin/sh
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
exec "$HERE/usr/bin/inkwood" "$@"
APPRUN
chmod 755 "$APPDIR/AppRun"

cat > "$APPDIR/inkwood.desktop" <<'DESKTOP'
[Desktop Entry]
Type=Application
Name=Inkwood
GenericName=Writing Atelier
Comment=Where stories take root. Write manuscripts and build worlds.
Exec=inkwood
Icon=inkwood
Terminal=false
StartupNotify=false
Categories=Office;WordProcessor;
Keywords=writing;novel;fiction;worldbuilding;manuscript;story;
X-AppImage-Version=1.0.0
DESKTOP
cp "$APPDIR/inkwood.desktop" "$APPDIR/usr/share/applications/inkwood.desktop"

echo "Compressing…"
rm -f "$ROOT/build/inkwood.squashfs"
mksquashfs "$APPDIR" "$ROOT/build/inkwood.squashfs" \
  -root-owned -noappend -comp gzip -no-progress -quiet

mkdir -p "$DIST"
rm -f "$OUT"
cat "$RUNTIME" "$ROOT/build/inkwood.squashfs" > "$OUT"
chmod 755 "$OUT"

echo "Built $OUT ($(du -h "$OUT" | cut -f1))"
