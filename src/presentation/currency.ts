import {
  compactCount,
  type CompactCountOptions,
  groupedCount,
  signedText,
} from "@andornaut/game-kit/runtime/lines";

import { type Cents, cents } from "../units.ts";

// Money is counted in cents and shown in whole dollars, with thousands separated.
export function dollarText(amount: Cents): string {
  return `$${dollarAmountText(amount)}`;
}

// dollarText without its "$", for a screen that draws the "$" apart.
export function dollarAmountText(amount: Cents): string {
  return groupedCount(Math.floor(amount / 100));
}

// The short form's units, each a thousand times the one before it, from a thousand: one
// decimal under ten of a unit, and on to the next unit past 999 of one.
const SHORT_DOLLARS: CompactCountOptions = {
  from: 1_000,
  rounding: "floor",
  trailingZero: "drop",
  units: [
    { decimalsBelow: 10, most: 999, size: 1e3, suffix: "k" },
    { decimalsBelow: 10, most: 999, size: 1e6, suffix: "M" },
    { decimalsBelow: 10, most: 999, size: 1e9, suffix: "B" },
    { decimalsBelow: 10, size: 1e12, suffix: "T" },
  ],
};

// dollarAmountText at most three digits long, rounded down, for a slot too narrow for the full
// amount: whole dollars under a thousand, else in the largest unit it reaches, with one decimal
// under ten of it ("1.2k", "12k", "123M", "1.2B").
export function shortDollarAmountText(amount: Cents): string {
  return compactCount(SHORT_DOLLARS, Math.floor(amount / 100));
}

// A change in money with its sign: "+$240", "−$12".
export function signedDollarText(amount: number): string {
  return signedText(amount, dollarText(cents(Math.abs(amount))));
}

// signedDollarText in the short form, for a column too narrow for the full amount: "+$240",
// "−$1.2k", and an amount under a whole dollar either way as "$0", with no sign.
export function signedShortDollarText(amount: number): string {
  const dollars = `$${shortDollarAmountText(cents(Math.abs(amount)))}`;
  return Math.abs(amount) < 100 ? dollars : signedText(amount, dollars);
}
