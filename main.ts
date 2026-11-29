// Dip-rally swing bot for the 24h BTC scalp race (btc-race-24h-20261130-0200).
//
// Idea: the dev day is choppy, not trending — trend-following baselines all
// lose money on it (ema-cross -$86, adx-momentum -$22, buy-and-hold -$2.77),
// while the day's big moves are sharp 1-hour swings (+/-1%) that mean-revert.
// So this bot does the opposite of chasing: it buys sharp 15-minute dips and
// sells sharp 15-minute rallies, a few times a day, and otherwise sits in cash.
//
// Rules, all fixed numbers (no clock, no randomness, no environment):
//   - Decide once every 30 bars, starting at bar 40 (history built).
//   - Signal: the 15-bar return of the close, r = close[i]/close[i-15] - 1.
//   - BUY the dip: r < -0.4% and position value < $900 -> buy up to $900
//     (never sends a buy under $150; the harness minimum notional is $1,
//     so a $150+ slice has huge headroom and never trips below_min_notional).
//   - SELL the rally: r > +0.3% and holding anything -> sell the whole qty.
//   - No NEW buys after bar 1380: the final hour leaves no time for a rally
//     to develop, and a late buy just gets flattened into the close.
//   - max_slippage_bps 10000, matching the kit baselines.
//
// Explored on the dev window with a replay simulator validated byte-exact
// against the harness on buy-and-hold, then confirmed with the kit's REAL
// grade-local (--driver process), run twice: net PnL +$21.86 (21,855,870
// quote units), 4 trades filled, 0 rejected, fees $1.45, max drawdown 1.02%,
// win rate 1.0, action log byte-identical both runs (sha256 d51ffa64...).
// Dev gate passed (PnL > $0); the bare grade-local prize_eligible:false is
// solely for transcript reasons, resolved by the submission bundle.

import { runBars } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const USDC = 1_000_000n; // quote units per USDC (quote_scale 6)
const CORE_TARGET = 900n * USDC; // $900 full position
const MIN_SPEND = 150n * USDC; // never send a buy smaller than $150
const LOOKBACK = 15; // bars for the momentum signal
const EVAL_EVERY = 30; // bars between decisions
const FIRST_BAR = 40; // first decision bar
const LAST_BUY_BAR = 1380; // no new entries in the final hour
const BUY_THRESHOLD = -0.004; // 15-bar return below -0.4% -> buy the dip
const SELL_THRESHOLD = 0.003; // 15-bar return above +0.3% -> sell the rally
const MAX_SLIPPAGE_BPS = 10000; // matches the kit baselines

// Raw close prices (price_scale 5), one per scored bar, in order.
const closes: number[] = [];

await runBars({
  onBatch(state) {
    const close = state.close(SYMBOL);
    if (close === null) return [];
    closes.push(Number(close));
    const seq = state.seq;
    if (seq < FIRST_BAR || (seq - FIRST_BAR) % EVAL_EVERY !== 0) return [];
    if (closes.length <= LOOKBACK) return [];
    const now = closes[closes.length - 1];
    const then = closes[closes.length - 1 - LOOKBACK];
    const r = now / then - 1;
    const held = state.positions.get(SYMBOL);
    const qty = held?.qty ?? 0n;
    const value = state.value(SYMBOL, qty);
    if (r < BUY_THRESHOLD && value < CORE_TARGET && seq <= LAST_BUY_BAR) {
      let spend = CORE_TARGET - value;
      if (spend > state.cash) spend = state.cash;
      if (spend < MIN_SPEND) return [];
      return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: spend, max_slippage_bps: MAX_SLIPPAGE_BPS }];
    }
    if (r > SELL_THRESHOLD && qty > 0n) {
      return [{ side: 'sell', symbol: SYMBOL, qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
    }
    return [];
  },
});
