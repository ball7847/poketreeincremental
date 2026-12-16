// Nonnegative decimal scientific magnitude: mantissa * 10^exponent.
// Designed for game currencies beyond 1e1000; NOT a general arbitrary precision library.
// Exponent is a safe integer; small quantities are rounded to IEEE-754 mantissa precision.
const MAX_EXPONENT = Number.MAX_SAFE_INTEGER;
export class LargeNumber {
  constructor(mantissa, exponent = 0) {
    if (!Number.isFinite(mantissa) || mantissa < 0 || !Number.isSafeInteger(exponent)) {
      throw new RangeError("Invalid magnitude");
    }
    if (mantissa === 0) { this.m = 0; this.e = 0; return; }
    const offset = Math.floor(Math.log10(mantissa));
    const e = exponent + offset;
    if (!Number.isSafeInteger(e) || Math.abs(e) > MAX_EXPONENT) throw new RangeError("Exponent overflow");
    const m = mantissa / 10 ** offset;
    if (!Number.isFinite(m) || m <= 0) throw new RangeError("Invalid mantissa");
    this.m = m >= 10 ? m / 10 : m < 1 ? m * 10 : m;
    this.e = e + (m >= 10 ? 1 : m < 1 ? -1 : 0);
    if (!Number.isSafeInteger(this.e)) throw new RangeError("Exponent overflow");
    Object.freeze(this);
  }
  static from(value) {
    if (value instanceof LargeNumber) return value;
    if (typeof value === "number") return new LargeNumber(value);
    if (typeof value !== "string") throw new TypeError("Magnitude must be a number or string");
    const input = value.trim();
    const match = /^(\d+(?:\.\d+)?|\.\d+)(?:e([+-]?\d+))?$/i.exec(input);
    if (!match) throw new RangeError("Invalid decimal representation");
    const rawExp = match[2] ?? "0";
    const exponent = Number(rawExp);
    if (!Number.isSafeInteger(exponent)) throw new RangeError("Exponent overflow");
    const mantissa = Number(match[1]);
    if (!Number.isFinite(mantissa)) {
      // accept long plain integer strings without converting their entire value to Number
      const digits = match[1].replace(".", "").replace(/^0+/, "");
      if (!digits) return new LargeNumber(0);
      const dot = match[1].indexOf(".");
      const before = dot === -1 ? match[1].length : dot;
      const initialZeros = (match[1].slice(0,before).match(/^0*/) ?? [""])[0].length;
      const power = before - initialZeros - 1 + exponent;
      return new LargeNumber(Number(digits.slice(0, 16)) / 10 ** (Math.min(digits.length,16) - 1),power);
    }
    return new LargeNumber(mantissa,exponent);
  }
  compare(other) {
    const x=LargeNumber.from(other);
    if (this.m===0 || x.m===0) return Math.sign(this.m-x.m);
    return this.e===x.e ? Math.sign(this.m-x.m) : Math.sign(this.e-x.e);
  }
  add(other) {
    const x=LargeNumber.from(other);
    if (!this.m) return x; if (!x.m) return this;
    const big=this.compare(x)>=0 ? this : x, small=big===this ? x : this;
    const delta=big.e-small.e;
    if (delta>16) return big;
    return new LargeNumber(big.m+small.m*10**(-delta),big.e);
  }
  sub(other) {
    const x=LargeNumber.from(other);
    if (this.compare(x)<0) throw new RangeError("Negative game currency");
    if (this.compare(x)===0) return new LargeNumber(0);
    const delta=this.e-x.e;
    if (delta>16) return this;
    const difference=this.m-x.m*10**(-delta);
    return new LargeNumber(Math.max(0,difference),this.e);
  }
  mul(other) {
    const x=LargeNumber.from(other);
    if (!this.m || !x.m) return new LargeNumber(0);
    return new LargeNumber(this.m*x.m,this.e+x.e);
  }
  div(other) {
    const x=LargeNumber.from(other);
    if (!x.m) throw new RangeError("Division by zero");
    if (!this.m) return new LargeNumber(0);
    return new LargeNumber(this.m/x.m,this.e-x.e);
  }
  powInt(n) {
    if (!Number.isSafeInteger(n) || n<0) throw new RangeError("Invalid power");
    let result=LargeNumber.from(1),base=this,k=n;
    while(k>0) { if(k%2) result=result.mul(base); k=Math.floor(k/2); if(k)base=base.mul(base); }
    return result;
  }
  toString() { return this.m===0 ? "0" : `${this.m.toPrecision(15)}e${this.e>=0?"+":""}${this.e}`; }
  format() {
    if (!this.m) return "0";
    if (this.e>=6 || this.e<=-4) return `${this.m.toFixed(3)}e${this.e}`;
    const value=this.m*10**this.e;
    return value>=100 ? Math.floor(value).toLocaleString("ko-KR") : value.toLocaleString("ko-KR",{maximumFractionDigits:2});
  }
}
