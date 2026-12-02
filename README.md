# PixelMagic — Make Every Day Special

A Chrome extension (Manifest V3) that decorates the websites you visit for holidays and special days — snow at Christmas, flags on Republic Day, hearts on Valentine's Day — without getting in the way of the page.

## Shortcuts & quick controls

- **Alt+Shift+D** turns decorations on or off from any tab (change it at `chrome://extensions/shortcuts`).
- **Snooze** for an hour or the rest of the day from the popup or by right-clicking the toolbar icon.
- **Right-click any page** to turn decorations off or on for that site.
- **New Year's Eve:** a 10-second countdown and fireworks at midnight on the tab you're looking at (Settings → Animation preferences, with a "Try it" preview).

## Chrome'a yükleme (Türkçe)

1. Bağımlılıkları kur ve eklentiyi derle:
   ```
   npm install
   npm run build
   ```
2. Chrome'da adres çubuğuna `chrome://extensions` yaz.
3. Sağ üstteki **Geliştirici modu**nu aç.
4. **Paketlenmemiş öğe yükle**ye tıkla ve projedeki **`dist`** klasörünü seç.
5. Araç çubuğundaki yapboz simgesinden PixelMagic'i sabitle. Kurulumdan sonra karşılama sayfası otomatik açılır.

Kodda değişiklik yaptıktan sonra `npm run build` çalıştır ve `chrome://extensions` sayfasında PixelMagic kartındaki yenile (↻) düğmesine bas.

## Install in Chrome (English)

1. `npm install` then `npm run build`
2. Open `chrome://extensions` and turn on **Developer mode**
3. Click **Load unpacked** and select the **`dist`** folder
4. Pin PixelMagic from the puzzle-piece menu

## Publishing to the Chrome Web Store

```
npm run package
```

This builds and writes `release/pixelmagic-v<version>.zip` (manifest at the zip root), ready to upload in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole). Bump `version` in `public/manifest.json` before each upload.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server for UI work: `/popup.html`, `/options.html`, and `/demo.html` (a mock article page running the real decorations) |
| `npm run build` | Typecheck + build the extension into `dist/` |
| `npm run package` | Build + zip into `release/` |
| `npm run icons` | Regenerate PNG icons from `src/brand/pixelmagic-logo.svg` |

## Project layout

```
public/manifest.json         MV3 manifest (permissions: storage, activeTab, alarms, notifications)
public/_locales/{en,tr}      Extension name/description shown by Chrome
src/background/              Service worker — toolbar badge, occasion notifications
src/content/                 Content script — mounts decorations on web pages
src/engine/                  Canvas particles + SVG ornaments (shared by pages and previews)
src/data/themes.ts           Theme catalog and occasion dates
src/lib/                     Settings storage, date logic, site rules, i18n (EN/TR)
src/ui/                      Reusable component system
src/popup/                   Toolbar popup (380px)
src/options/                 Full-page app: gallery, customize, special days, websites, settings, brand kit
```

## Before publishing

- Replace the placeholder feedback address `hello@pixelmagic.app` and the Web Store link in `src/lib/nav.ts` and `src/options/pages/SettingsPage.tsx`.
- Ramazan and Kurban Bayramı dates (`src/data/themes.ts`) are lunar estimates for 2026–2028; confirm against the Diyanet calendar and extend the table for later years.
