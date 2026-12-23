import { mask } from './math';

export interface AxiInputs {
  readonly awvalid?: boolean;
  readonly awaddr?: number;
  readonly wvalid?: boolean;
  readonly wdata?: number;
  readonly wstrb?: number;
  readonly bready?: boolean;
  readonly arvalid?: boolean;
  readonly araddr?: number;
  readonly rready?: boolean;
}
export interface AxiOutputs {
  readonly awready: boolean;
  readonly wready: boolean;
  readonly bvalid: boolean;
  readonly arready: boolean;
  readonly rvalid: boolean;
  readonly rdata: number;
}

/** One-cycle model of a single-outstanding, independently buffered AXI4-Lite register file. */
export class AxiLiteRegisterFile {
  readonly #regs: Uint32Array;
  readonly #bytes: number;
  readonly #dataMask: number;
  #aw: number | undefined;
  #wd: number | undefined;
  #ws: number;
  #bvalid = false;
  #rvalid = false;
  #rdata = 0;
  constructor(
    readonly count = 8,
    readonly dataWidth = 32,
  ) {
    if (
      !Number.isInteger(count) ||
      count < 1 ||
      !Number.isInteger(dataWidth) ||
      dataWidth < 8 ||
      dataWidth > 32 ||
      dataWidth % 8 !== 0
    )
      throw new RangeError('invalid AXI register geometry');
    this.#regs = new Uint32Array(count);
    this.#bytes = dataWidth / 8;
    this.#dataMask = mask(dataWidth);
    this.#ws = 0;
  }
  get registers(): readonly number[] {
    return Array.from(this.#regs);
  }
  reset(): void {
    this.#regs.fill(0);
    this.#aw = undefined;
    this.#wd = undefined;
    this.#ws = 0;
    this.#bvalid = false;
    this.#rvalid = false;
    this.#rdata = 0;
  }
  tick(input: AxiInputs = {}): AxiOutputs {
    const out: AxiOutputs = {
      awready: this.#aw === undefined && !this.#bvalid,
      wready: this.#wd === undefined && !this.#bvalid,
      bvalid: this.#bvalid,
      arready: !this.#rvalid,
      rvalid: this.#rvalid,
      rdata: this.#rdata,
    };
    if (this.#bvalid && input.bready) this.#bvalid = false;
    if (this.#rvalid && input.rready) this.#rvalid = false;
    if (out.awready && input.awvalid) this.#aw = (input.awaddr ?? 0) >>> 0;
    if (out.wready && input.wvalid) {
      this.#wd = (input.wdata ?? 0) & this.#dataMask;
      this.#ws = input.wstrb ?? 2 ** this.#bytes - 1;
    }
    if (!this.#bvalid && this.#aw !== undefined && this.#wd !== undefined) {
      const index = Math.floor(this.#aw / this.#bytes);
      if (index < this.count)
        for (let lane = 0; lane < this.#bytes; lane++)
          if ((this.#ws & (1 << lane)) !== 0) {
            const laneMask = (0xff << (lane * 8)) >>> 0;
            this.#regs[index] =
              ((this.#regs[index]! & ~laneMask) | (this.#wd & laneMask)) & this.#dataMask;
          }
      this.#aw = undefined;
      this.#wd = undefined;
      this.#bvalid = true;
    }
    if (out.arready && input.arvalid) {
      const index = Math.floor((input.araddr ?? 0) / this.#bytes);
      this.#rdata = index < this.count ? this.#regs[index]! : 0;
      this.#rvalid = true;
    }
    return out;
  }
}
