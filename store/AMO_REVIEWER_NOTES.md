# Notes to Reviewer (addons.mozilla.org)

Paste the block below into **Notes to Reviewer** when submitting.

```
PixelMagic decorates web pages with seasonal/holiday themes. It makes no network requests, loads no remote code and collects no data. Settings are kept in storage.sync.

SOURCE CODE
The add-on is built from TypeScript/React with Vite. Full source: https://github.com/Tamerefe/PixelMagic (MIT). The same source is attached as pixelmagic-source-<version>.zip.

BUILD INSTRUCTIONS
Requirements: Node.js 24 (tested with 24.22.0) and npm 11, on Windows, macOS or Linux.
1. Unzip the source package (or clone the tag v<version> from GitHub).
2. npm ci
3. npm run build
The Firefox add-on is produced in dist-firefox/ (identical to the uploaded package). dist/ is the Chrome/Edge build of the same code; scripts/firefox.mjs only rewrites manifest.json for Firefox.

WHAT TO LOOK AT
- Content script: src/content/index.ts → decoration engine in src/engine/ (canvas particles + static SVG ornaments in a closed shadow root with pointer-events: none).
- Celebration reactions: src/lib/reactions.ts reads only the accessibility label of the element the user clicks, to decide whether to play an animation. Nothing is stored or sent.
- No innerHTML in our own code (ornaments are parsed with DOMParser). The two remaining web-ext lint warnings are inside React DOM (dangerouslySetInnerHTML support).

HOW TO TEST
After installing, any http(s) page shows the current theme (in December: snowfall, string lights, a tree and gifts). Settings → "Celebration reactions" → "Try it" shows the click animation. Settings → "New Year's Eve countdown" → "Try it" previews the midnight moment.
```
