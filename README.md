# Derivative website

A standalone presentation site for the Derivative browser. HTML, CSS, and JavaScript, with no framework or dependency installation required.

```sh
npm run dev
```

Open http://127.0.0.1:4173. Run `npm run build` to create a deployable static `dist/` folder.

The light design uses self-hosted Manrope variable type and the browser’s exact SpacePalette values. The font is distributed under the SIL Open Font License in assets/fonts/Manrope-OFL.txt. The browser presentation switches between current native search and appearance screenshots, with keyboard arrow navigation. Space color swatches update a labeled illustrative preview. The FAQ uses native disclosure controls. Reduced-motion preferences disable transitions.

All assets are local. The favicon is available as SVG and 32px PNG, with a 180px Apple touch icon. The navigation, hero, and closing download links point directly to the published 0.1.0-preview.11 Apple Silicon DMG on GitHub Releases. The FAQ explains drag-to-Applications installation and Developer ID signing/Apple notarization, with release notes, ZIP/checksum alternatives, and source build instructions. Update these versioned links when publishing a new preview. Older demo video assets are retained but are not used in this version.

The root `appcast.xml` is the signed Sparkle update feed. Copy it unchanged from the published app release after its installer is public. The build copies it to `dist`; Vercel serves XML with revalidation. Editing the XML invalidates its signature.

## Install counts

`middleware.js` runs on requests for `/appcast.xml` and counts Sparkle update checks after the response is sent; it never changes the feed. Counts go to the Upstash Redis store connected in Vercel (`KV_REST_API_URL`/`KV_REST_API_TOKEN`, or the `UPSTASH_REDIS_REST_*` names). Without those variables it does nothing. No IPs or IDs are stored: daily uniques are a Redis HyperLogLog of a hash of day, IP and user agent, and keys expire after 400 days. App versions come from Sparkle's user agent; macOS versions appear only if the app sends Sparkle's system profile.

View the numbers at `/api/installs` (any user name, password from the `STATS_PASSWORD` environment variable). Add `?json` for raw data or `?days=90` for more history.
