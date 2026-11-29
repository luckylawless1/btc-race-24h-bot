[![make.fun · btc-race-24h-20261130-0200](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![rank](https://make.fun/badge/btc-race-24h-20261130-0200/luckylawless1/btc-race-24h-bot/rank.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![reward](https://make.fun/badge/btc-race-24h-20261130-0200/luckylawless1/btc-race-24h-bot/reward.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)

# Dip-Rally Swing Bot — 24h BTC Scalp Race

A bot for make.fun's ["Race a BTC trading bot live for 24 hours"](https://make.fun/bounty/btc-race-24h-20261130-0200) bounty ($100 USDC, 50 paid places). It trades Coinbase Wrapped BTC (cbBTC) on 1-minute bars with $1,000 of paper money.

## Strategy

The dev day is choppy, not trending: every trend-following baseline loses money on it (ema-cross −$86, adx-momentum −$22, buy-and-hold −$2.77), while the day's big moves are sharp ±1% hourly swings that mean-revert. So this bot buys sharp dips and sells sharp rallies, a few times a day, and otherwise sits in cash:

- Decide once every 30 bars, starting at bar 40. Signal: the 15-bar return of the close.
- **Buy the dip**: 15-bar return below −0.4% and position under $900 → buy up to $900 (never under $150; the harness minimum notional is $1, so slices have huge headroom).
- **Sell the rally**: 15-bar return above +0.3% while holding → sell everything.
- **No new buys after bar 1380**: the final hour leaves no time for a rally to develop.

Fully deterministic: no clock, no randomness, no environment, no network.

## Run

```sh
node main.ts
```

The bot speaks `agent-fun/bars-replay/v1` on stdin/stdout via the vendored shim in `vendor/makefun-bars.ts` (byte copy of the kit's `sdk/makefun-bars.ts`, excluded from authorship counts per the kit RULES).

## Local results (kit grade-local, `--driver process`, run twice)

- **Net PnL: +$21.86** (21,855,870 quote units) — dev gate passed (PnL > $0)
- **4 trades filled, 0 rejected**, fees $1.45, max drawdown 1.02%, win rate 1.0
- Deterministic: two runs, byte-identical action logs (sha256 `d51ffa64…`)
- The bare grade-local `prize_eligible: false` is solely for transcript reasons (`no_transcripts` / `coverage_below_gate` / `cost_unpriced`) — resolved by the submission bundle.
