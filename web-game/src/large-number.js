import Decimal from "break_eternity.js";

// Stable game-facing adapter. Treat game amounts as nonnegative and finite.
// break_eternity.js is a layered-magnitude library, NOT exact arbitrary precision.
const VALID_DECIMAL = /^(?:(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|e{1,}\d+(?:\.\d+)?)$/i;
const VALID_LAYERED = /^\(e\^\d+\)[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/i;
function checkedDecimal(decimal) {
  if (!decimal || !Number.isFinite(decimal.sign) ||
      !Number.isFinite(decimal.layer) || !Number.isFinite(decimal.mag) ||
      decimal.sign < 0 || decimal.layer < 0) {
    throw new RangeError("Invalid or non-finite game magnitude");
  }
  return decimal;
}
function construct(value) {
  if (value instanceof LargeNumber) return value.raw;
  if (value instanceof Decimal) return checkedDecimal(new Decimal(value));
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) throw new RangeError("Invalid game magnitude");
    return checkedDecimal(new Decimal(value));
  }
  if (typeof value !== "string" || value.length > 256 || !(VALID_DECIMAL.test(value) || VALID_LAYERED.test(value))) {
    throw new RangeError("Invalid decimal representation");
  }
  // A single scientific exponent beyond JS-safe precision is not a trustworthy save value.
  const singleExponent = /^(?:\d+(?:\.\d*)?|\.\d+)e([+-]?\d+)$/i.exec(value);
  if (singleExponent && !Number.isSafeInteger(Number(singleExponent[1]))) {
    throw new RangeError("Exponent exceeds safe input precision");
  }
  return checkedDecimal(new Decimal(value));
}
export class LargeNumber {
  constructor(value) {
    this.raw = construct(value);
    Object.freeze(this);
  }
  static from(value) { return value instanceof LargeNumber ? value : new LargeNumber(value); }
  compare(other) { return this.raw.cmp(LargeNumber.from(other).raw); }
  add(other) { return new LargeNumber(checkedDecimal(this.raw.add(LargeNumber.from(other).raw))); }
  sub(other) {
    const x=LargeNumber.from(other);
    if (this.compare(x)<0) throw new RangeError("Negative game currency");
    return new LargeNumber(checkedDecimal(this.raw.sub(x.raw)));
  }
  mul(other) { return new LargeNumber(checkedDecimal(this.raw.mul(LargeNumber.from(other).raw))); }
  div(other) {
    const x=LargeNumber.from(other);
    if (x.raw.sign===0) throw new RangeError("Division by zero");
    return new LargeNumber(checkedDecimal(this.raw.div(x.raw)));
  }
  floor() { return new LargeNumber(checkedDecimal(this.raw.floor())); }
  powInt(value) {
    if (!Number.isSafeInteger(value) || value<0) throw new RangeError("Invalid integer power");
    return new LargeNumber(checkedDecimal(this.raw.pow(value)));
  }
  toString() { return this.raw.toString(); }
  format() {
    if (this.raw.sign===0) return "0";
    if (this.raw.layer >= 2) return this.toString();
    const ordinary = this.raw.toNumber();
    if (Number.isFinite(ordinary) && ordinary >= 0.0001 && ordinary < 1e6) {
      return ordinary >= 100 ? Math.floor(ordinary).toLocaleString("ko-KR") :
        ordinary.toLocaleString("ko-KR",{maximumFractionDigits:2});
    }
    return this.toString();
  }
}
export const LARGE_NUMBER_ENGINE = "break_eternity.js@2.1.3";
