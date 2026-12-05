# Changelog

All notable changes to PixelMagic are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/): **major** for breaking changes,
**minor** for new features, **patch** for fixes.

## [1.1.0] — 2026-12-05

### Added
- **Sensitive-page protection** (on by default): PixelMagic never runs on banking, payment and checkout pages, e-Devlet and tax sites, or any page with a card-number, CVV or SMS-code field — including forms that appear later. Optionally also on sign-in pages. Toggle in Websites or Settings → Privacy.
- **Page-aware decorations:** falling decorations stay in the empty space around a page — they pass behind text, images, videos and controls instead of over them.
- **Settling snow:** snow piles up along the top edge of videos and large images (never on the picture itself), and sweeping the cursor over it brushes it off.
- **Cursor play:** flakes drift away from the mouse pointer.
- **Automatic performance tuning:** on slower machines the animation quietly drops to 30 (or 20) frames per second.
- **Firefox support** (Firefox 140+): `npm run build` now also produces `dist-firefox/`, and `npm run package` zips both builds.
- **Celebration reactions:** a small themed burst when you like, share, save or reply on any site. Buttons are recognised by their accessibility labels and never modified; each kind can be switched off in Settings or per site.
- **Keyboard shortcut** Alt+Shift+D to turn decorations on or off from any tab.
- **Snooze** for an hour or the rest of the day, from the popup or the toolbar icon's right-click menu.
- **Right-click menu** on any page to turn decorations off or on for that site.
- **New Year's Eve moment:** a 10-second countdown and fireworks at midnight, with a "Try it" preview in Settings.
- **New occasions:** Mother's Day, Father's Day and the five Kandil nights (Regaip, Miraç, Berat, Kadir Gecesi, Mevlid).
- **November 10 memorial mode:** a still, respectful look (black ribbon, flag at half-mast), no countdown and no festive wording.
- Weekly preview notification.
- Privacy policy ([PRIVACY.md](PRIVACY.md)), linked from Settings.
- Feedback now opens a pre-filled GitHub issue; store images and listing texts in `store/`.

### Changed
- Ramazan and Kurban Bayramı dates are computed from the Hijri calendar for every year instead of a fixed table.
- The Turkish "National Days" category is now "Milli Günler", so memorial days are not listed as bayrams.
- The version number now lives only in `package.json`.

### Fixed
- Bats, balloons, hearts and leaves are never sliced by page content: they fade out while crossing it, and bats steer around text. Bats also have a faint glow so they show on dark sites.
- Decorations start reliably on heavy pages that load slowly (e.g. video sites).
- With “reduce motion”, the still frame now uses the current page layout.
- Opening Customize directly (e.g. from the popup) no longer shows the default values as unsaved changes — applying them could have overwritten your settings.
- String lights no longer hang over site headers (search boxes, sign-in links).
- Ornaments no longer cover text in Firefox.
- White snow is visible on light-coloured websites.
- The logo no longer disappears in the compact (narrow window) layout.
- The Settings side menu now follows scrolling.
- The popup stays within Chrome's 600px height limit.

## [1.0.0] — 2026-12-02

### Added
- First release: toolbar popup, theme gallery, appearance editor with live preview, special days manager, website manager, settings and brand kit.
- 19 themes for seasons, holidays, celebrations and Turkish national days, chosen automatically by date.
- Decoration engine (canvas particles and SVG ornaments) that avoids links, buttons, forms and text, and pauses in fullscreen video and background tabs.
- English and Turkish interface.

[1.1.0]: https://github.com/Tamerefe/PixelMagic/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Tamerefe/PixelMagic/releases/tag/v1.0.0
