[![make.fun · news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/pwbhalashao/news-image-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/pwbhalashao/news-image-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)

# 3 December 2026 — World News in One Image

A make.fun entry for the "Sum up 3 December's world news in one image"
competition. `main.ts` draws the infographic in code — its own small PNG
encoder (node:zlib), its own 5x7 bitmap font, a 2x3 story grid — and writes
one image to `$MAKEFUN_OUTPUT_DIR/entry.png` (default `/output`).

Node 22, standard library only, no network. Two runs write byte-identical
output. The image is 1024x1024 and well under the 1 MiB cap.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## The six stories (Thursday 3 December 2026)

1. **Middle East** — Tanker hits mine in Hormuz Strait (IRGC: blast on the
   southern exit route). Source: Reuters, via Just Security Early Edition.
2. **Ukraine** — Russian strike hits Kyiv mall; mayor: 4 killed in Obolon
   district. Source: BBC / Reuters.
3. **Israel** — Eisenkot nears ousting Netanyahu; allies defy Bennett, back
   coalition. Source: Reuters.
4. **Climate** — Strongest El Nino since the 1950s; UN weather agency
   confirms record. Source: UN World Meteorological Organization, via BBC.
5. **Nepal** — Nepal flood toll rises to 5,366; 4,000 missing declared dead.
   Source: BBC / AP.
6. **Markets** — Bitcoin sinks 14% to $52,000; fall follows NSA encryption
   warning. Source: Investopedia (CoinDesk).

## License

MIT — see LICENSE.
