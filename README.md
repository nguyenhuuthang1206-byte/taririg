# TariRig

How much XTM can your machine expect to mine today? TariRig answers that from live Tari network data.

Live: https://nguyenhuuthang1206-byte.github.io/taririg/ · [40-second demo](https://youtu.be/i3-WH2LkuG8)

- Four algorithms: Tari RandomX, merge-mined RandomX, SHA-3x, Cuckaroo 29
- XTM per day, electricity cost, net value, and the odds of finding a solo block within 30 days
- A link that restores your setup, so you can compare rigs with other miners
- English, 中文, Tiếng Việt
- Static files only: no account, no tracking code, no backend

## How the estimate works

    share        = yours / (network + yours)
    blocks / day = share × 1440 / target minutes per algorithm
    XTM / day    = blocks / day × median reward of recent blocks
    P(>=1 solo block in 30 days) = 1 − exp(−30 × blocks / day)

Network hashrate and rewards come from the public JSON of [textexplore.tari.com](https://textexplore.tari.com/), the XTM price from CoinGecko. Luck, pool fees and difficulty changes move real results.

## Run it

    python -m http.server 8765    # then open http://localhost:8765
    node --test                   # math and data-reader tests

MIT licensed.
