export class RoundRobinArbiter {
  #cursor = 0;
  constructor(readonly requesters: number) {
    if (!Number.isInteger(requesters) || requesters < 1 || requesters > 32)
      throw new RangeError('requesters must be 1..32');
  }
  get cursor(): number {
    return this.#cursor;
  }
  grant(requests: number): number {
    const validMask = this.requesters === 32 ? 0xffff_ffff : 2 ** this.requesters - 1;
    const active = requests & validMask;
    for (let offset = 0; offset < this.requesters; offset++) {
      const index = (this.#cursor + offset) % this.requesters;
      if ((active & (1 << index)) !== 0) {
        this.#cursor = (index + 1) % this.requesters;
        return 1 << index;
      }
    }
    return 0;
  }
}
