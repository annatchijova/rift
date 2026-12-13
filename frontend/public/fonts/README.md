# Self-hosted fonts

Three families, latin subset only, served from this origin so no page makes a
third-party font request:

| File | Family | Weights | Licence |
|---|---|---|---|
| `source-serif-4.woff2` | Source Serif 4 (Adobe) | variable 400-600 | `OFL-SourceSerif4.txt` |
| `inter.woff2` | Inter (Rasmus Andersson) | variable 400-700 | `OFL-Inter.txt` |
| `ibm-plex-mono-400.woff2`, `ibm-plex-mono-500.woff2` | IBM Plex Mono (IBM) | 400, 500 | `OFL-IBMPlexMono.txt` |

All three are under the SIL Open Font License 1.1. The `.woff2` files are
Google Fonts' own latin subsets, committed unmodified under their original
names; the licence texts come from each project's upstream repository. The
`@font-face` rules that use them are in `../../src/fonts.css`.
