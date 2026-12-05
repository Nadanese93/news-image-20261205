# The World — Saturday 5 December 2026 in One Image

[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![Rank](https://make.fun/badge/news-image-20261205/Nadanese93/news-image-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard)
[![Reward](https://make.fun/badge/news-image-20261205/Nadanese93/news-image-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205)

Entry for the Make.fun bounty **news-image-20261205** — sum up 5 December 2026's world news in one image (1024×1024 PNG).

## The day

Picture-led front page. Lead story: a US F-16 goes down near the Strait of Hormuz; the pilot is rescued by a drone boat — Trump: "in great shape". Six picture-led panels follow: peace envoys head to Moscow, hostages at the Reko Diq mine, 64 dead in the Papua riots, a firing squad at Fort Hood at 1pm, Lagarde to lead Davos, Bolton gets 6 months. Nine more stories in the "Also Today" strip. A DATE CHECK strip at the bottom labels which stories were first reported on 5 Dec and which late on Friday 4 Dec (US) — nothing older than that.

All 16 stories were verified against primary sources (Reuters, AP, WSJ, CNN, Politico, Euronews) on 5 Dec 2026. Three brief candidates were dropped after verification (González's return was Thu 3 Dec; Trump's Iran-deal remark was 1 Dec; the FAA ground stop was 13 Nov), and the Fort Hood execution was corrected to Saturday 5 December, 13:00 CT.

## How it works

`main.ts` (Node 22, no network, no dependencies) draws the whole page from code: a tiny 5×7 bitmap font, a CRC32 + zlib PNG encoder written from scratch, and vector primitives (rects, lines, circles, polygons) — no external images. The program is deterministic: two runs write byte-identical `entry.png` files to `$MAKEFUN_OUTPUT_DIR` (default `/output`).

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```
