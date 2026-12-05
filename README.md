# PixelMagic — Make Every Day Special

![Version](https://img.shields.io/github/package-json/v/Tamerefe/PixelMagic) ![License: MIT](https://img.shields.io/badge/license-MIT-green)

A browser extension for **Chrome, Edge and Firefox** (Manifest V3) that decorates the websites you visit for holidays and special days — snow at Christmas, flags on Republic Day, hearts on Valentine's Day — without getting in the way of the page.

![PixelMagic: decorations on a website, with the toolbar popup](store/images/en/1-hero.png)

## Features

- **23 themes that switch on by themselves** on the right day: seasons, holidays, celebrations and Turkish national days — including Ramazan and Kurban Bayramı and the Kandil nights, computed from the Hijri calendar for every year — plus your own special days.
- **Page-aware:** decorations stay in the empty space — behind text, images and videos — and snow settles on top of videos; sweep the cursor over it to brush it off.
- **Sensitive pages:** never runs on banking, payment and checkout pages (or any page with card / SMS-code fields); optional for sign-in pages.
- **Celebration reactions:** a small themed burst when you like, share, save or reply on any site — snowflakes at Christmas, hearts on Valentine's Day. Buttons are recognised by their accessibility labels and never modified; each kind can be switched off in Settings or per site.
- **New Year's Eve:** a 10-second countdown and fireworks at midnight on the tab you're looking at (Settings → Animation preferences, with a "Try it" preview).
- **November 10 memorial mode:** a still, respectful look with no animation.
- **Private:** no data collection, no tracking, no network requests — see [PRIVACY.md](PRIVACY.md). English and Turkish.

## Shortcuts & quick controls

- **Alt+Shift+D** turns decorations on or off from any tab. Change it at `chrome://extensions/shortcuts` (Chrome/Edge) or in Firefox via *Add-ons → ⚙ → Manage Extension Shortcuts*.
- **Snooze** for an hour or the rest of the day from the popup or by right-clicking the toolbar icon.
- **Right-click any page** to turn decorations off or on for that site.

## Kurulum (Türkçe)

Önce bağımlılıkları kur ve derle. Tek komut hem Chrome hem Firefox sürümünü üretir:

```
npm install
npm run build
```

**Chrome / Edge**

1. Adres çubuğuna `chrome://extensions` (Edge'de `edge://extensions`) yaz.
2. **Geliştirici modu**nu aç.
3. **Paketlenmemiş öğe yükle**ye tıkla ve **`dist`** klasörünü seç.
4. Yapboz simgesinden PixelMagic'i araç çubuğuna sabitle.

**Firefox** (140 veya üstü)

1. Adres çubuğuna `about:debugging#/runtime/this-firefox` yaz.
2. **Geçici Eklenti Yükle…** düğmesine tıkla ve **`dist-firefox/manifest.json`** dosyasını seç.
3. Geçici eklentiler Firefox kapanınca kaldırılır. Kalıcı kurulum için eklentinin addons.mozilla.org üzerinden imzalanması gerekir (aşağıya bak).

Kodda değişiklik yaptıktan sonra `npm run build` çalıştır ve eklentiyi tarayıcının eklenti sayfasından yeniden yükle.

## Install (English)

Run `npm install` and `npm run build` — this produces both builds.

- **Chrome / Edge:** open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the **`dist`** folder.
- **Firefox 140+:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick **`dist-firefox/manifest.json`**. Or run `npm run start:firefox` to launch a fresh Firefox profile with the add-on installed.

## Publishing

```
npm run package
```

This builds both versions and writes, in `release/`:

| File | Upload to |
| --- | --- |
| `pixelmagic-chrome-v<version>.zip` | [Chrome Web Store](https://chrome.google.com/webstore/devconsole) and [Microsoft Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge) |
| `pixelmagic-firefox-v<version>.zip` | [addons.mozilla.org](https://addons.mozilla.org/developers/) |

Run `npm run lint:firefox` first — it runs the same checks addons.mozilla.org does. Raise the version before each upload (see [Versioning](#versioning)).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server for UI work: `/popup.html`, `/options.html`, and `/demo.html` (a mock article page running the real decorations) |
| `npm run build` | Typecheck, build `dist/` (Chrome/Edge) and derive `dist-firefox/` |
| `npm run package` | Build + zip both versions into `release/` |
| `npm run lint:firefox` | Validate the Firefox build with Mozilla's `web-ext lint` |
| `npm run start:firefox` | Launch Firefox with the add-on installed |
| `npm run icons` | Regenerate PNG icons from `src/brand/pixelmagic-logo.svg` |

## Project layout

```
public/manifest.json         MV3 manifest (Chrome/Edge); scripts/firefox.mjs derives the Firefox one
public/_locales/{en,tr}      Extension name/description shown by the browser
src/background/              Background script — badge, notifications, shortcut, menus, snooze
src/content/                 Content script — mounts decorations on web pages
src/engine/                  Canvas particles, SVG ornaments, page layout awareness, New Year moment
src/data/themes.ts           Theme catalog and occasion date rules
src/lib/                     Settings, date logic (incl. Hijri calendar), site rules, sensitive pages, reactions, i18n
src/ui/                      Reusable component system
src/popup/                   Toolbar popup (380px)
src/options/                 Full-page app: gallery, customize, special days, websites, settings, brand kit
scripts/                     Build helpers: Firefox manifest, version sync, zips, checksums, icons, store images
store/                       Store listing texts, reviewer notes, release notes and store images
```

## Versioning

The version lives in **one place: `package.json`**. It is copied into the extension manifest automatically before every build, and shown in the popup and Settings. To release a new version:

```
npm version patch   # 1.1.0 → 1.1.1  bug fixes
npm version minor   # 1.1.0 → 1.2.0  new features
npm version major   # 1.1.0 → 2.0.0  breaking changes
```

Each command updates `package.json` and `public/manifest.json`, commits them and creates a `vX.Y.Z` git tag. Then add an entry to [CHANGELOG.md](CHANGELOG.md), run `npm run package` and push with `git push --follow-tags`.

## Releasing

Store texts, screenshots, reviewer notes and a step-by-step guide (in Turkish) are in [`store/`](store/README.md). The privacy policy is [PRIVACY.md](PRIVACY.md).

| Command | What it does |
| --- | --- |
| `npm run package` | Build and write the Chrome, Firefox and source zips plus `SHA256SUMS.txt` to `release/` |
| `npm run store:images` | Regenerate the store screenshots and promo images (EN/TR) |

## License

[MIT](LICENSE) © 2026 B. Tamer Akipek
