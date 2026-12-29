# Fonts

The public pages use their own font files in `assets/`; nothing is loaded from Google Fonts. All are under the SIL Open Font License 1.1.

To rebuild them:

```bash
mkdir fonts && cd fonts
for p in @fontsource-variable/hepta-slab @fontsource-variable/kufam @fontsource/ibm-plex-sans @fontsource/ibm-plex-sans-arabic @fontsource/ibm-plex-mono; do
  f=$(npm pack "$p" --silent) && mkdir -p "x/$p" && tar -xzf "$f" -C "x/$p"
done
cd .. && pip install fonttools brotli && python scripts/build-fonts.py fonts/x
```

The admin pages still load their fonts from Google, so the CSP keeps `fonts.googleapis.com` and `fonts.gstatic.com`.
