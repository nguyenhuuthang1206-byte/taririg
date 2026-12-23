# TariRig

How much XTM can your machine expect to mine today, and what do other machines get? TariRig answers from live Tari network data and a list of hashrates reported by miners.

Live: https://nguyenhuuthang1206-byte.github.io/taririg/ · [40-second demo](https://youtu.be/i3-WH2LkuG8)

- Four algorithms: Tari RandomX, merge-mined RandomX, SHA-3x, Cuckaroo 29
- XTM per day after pool fee, electricity cost, net value, and the odds of finding a solo block within 30 days
- A list of machines per algorithm: pick one to fill the form, or add your own without an account
- A link that restores your setup, so you can compare rigs with other miners
- English, 中文, Tiếng Việt
- No account, no cookies, no visitor profiles

## How the estimate works

    share        = yours / (network + yours)
    blocks / day = share × 1440 / target minutes per algorithm
    XTM / day    = blocks / day × median reward of recent blocks × (1 − pool fee)
    P(>=1 solo block in 30 days) = 1 − exp(−30 × blocks / day)

Network hashrate and rewards come from the public JSON of [textexplore.tari.com](https://textexplore.tari.com/), the XTM price from CoinGecko. Luck, pool fees and difficulty changes move real results.

## The machine list

Reports are stored as algorithm, hardware name, hashrate, power, mining software and date. They are not verified, and the page says so. Reference rows come from WhatToMine (SHA-3x) and Kryptex (C29) and are labelled.

`board/` is a small Cloudflare Worker with a D1 database. To limit repeats it keeps a salted hash of the visitor address that changes every day; old ones are deleted the next time someone sends a report. It also keeps daily totals of page opens and estimates, public at [/stats](https://taririg-board.pulse-x402-gateway.workers.dev/stats).

## Run it

    python -m http.server 8765    # then open http://localhost:8765
    node --test                   # math and data-reader tests

MIT licensed.
