import { grayEncode, mask } from './math';

/** Deterministic dual-clock FIFO model with two-stage Gray-pointer synchronizers. */
export class AsyncGrayFifo {
  readonly #memory: number[];
  readonly #pointerMask: number;
  readonly #dataMask: number;
  #writeBinary = 0;
  #readBinary = 0;
  #writeGray = 0;
  #readGray = 0;
  #readSync1 = 0;
  #readSync2 = 0;
  #writeSync1 = 0;
  #writeSync2 = 0;
  constructor(
    readonly addressWidth = 3,
    readonly dataWidth = 8,
  ) {
    if (!Number.isInteger(addressWidth) || addressWidth < 2 || addressWidth > 16)
      throw new RangeError('addressWidth must be 2..16');
    this.#memory = Array<number>(2 ** addressWidth).fill(0);
    this.#pointerMask = 2 ** (addressWidth + 1) - 1;
    this.#dataMask = mask(dataWidth);
  }
  get depth(): number {
    return this.#memory.length;
  }
  get writeGray(): number {
    return this.#writeGray;
  }
  get readGray(): number {
    return this.#readGray;
  }
  get full(): boolean {
    const top = 3 * 2 ** (this.addressWidth - 1);
    const compare = this.#readSync2 ^ top;
    return this.#writeGray === compare;
  }
  get empty(): boolean {
    return this.#readGray === this.#writeSync2;
  }
  writeTick(valid: boolean, data = 0): boolean {
    const oldSync1 = this.#readSync1;
    this.#readSync1 = this.#readGray;
    this.#readSync2 = oldSync1;
    const accepted = valid && !this.full;
    if (accepted) {
      this.#memory[this.#writeBinary % this.depth] = data & this.#dataMask;
      this.#writeBinary = (this.#writeBinary + 1) & this.#pointerMask;
      this.#writeGray = grayEncode(this.#writeBinary) & this.#pointerMask;
    }
    return accepted;
  }
  readTick(ready: boolean): number | undefined {
    const oldSync1 = this.#writeSync1;
    this.#writeSync1 = this.#writeGray;
    this.#writeSync2 = oldSync1;
    if (!ready || this.empty) return undefined;
    const value = this.#memory[this.#readBinary % this.depth]!;
    this.#readBinary = (this.#readBinary + 1) & this.#pointerMask;
    this.#readGray = grayEncode(this.#readBinary) & this.#pointerMask;
    return value;
  }
}
