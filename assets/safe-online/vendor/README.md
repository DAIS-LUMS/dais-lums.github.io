# Third-party files used by the audit page

These are saved here, unmodified, so `safe-online/audit.html` loads nothing from other sites.
They were downloaded from jsDelivr (an npm mirror); each matches the SHA-256 value below.

| File | What it is | Version | Licence | SHA-256 (base64) |
| ---- | ---------- | ------- | ------- | ---------------- |
| `d3.min.js` | D3, for the map projection, scales and drawing | 7.9.2 (npm `d3`) | ISC, Copyright Mike Bostock | `kSERCY6plQOm9JZzYdK73J2/WM+cZ4yOJ+WwLRoH8ME=` |
| `topojson-client.min.js` | Reads the world outline | 3.1.0 (npm `topojson-client`) | ISC, Copyright Mike Bostock | `Jc0CrkhsxQY+AhWk5M+xXeg3AMh6xIusTVfcaq8+u4k=` |
| `countries-110m.json` | World country outlines at 1:110m | 2.0.2 (npm `world-atlas`) | ISC package; the outlines come from Natural Earth, which is in the public domain | `JRbJFYZ8e68Y3exyeuxGwxVUGgfPs9eaZVmwXV6U7ug=` |

The ISC licence text is at https://opensource.org/license/isc-license-txt . To check a file:
`openssl dgst -sha256 -binary FILE | openssl base64 -A`.

Bahrain and Singapore are too small to appear in the 1:110m outlines, so `audit.js` marks them with pins.
