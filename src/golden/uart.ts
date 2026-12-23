export type UartFrame = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
export function encodeUartByte(value: number): UartFrame {
  const bits: number[] = [0];
  for (let i = 0; i < 8; i++) bits.push((value >>> i) & 1);
  bits.push(1);
  return bits as unknown as UartFrame;
}
export function decodeUartFrame(bits: readonly number[]): number {
  if (
    bits.length !== 10 ||
    bits.some((bit) => bit !== 0 && bit !== 1) ||
    bits[0] !== 0 ||
    bits[9] !== 1
  )
    throw new Error('invalid 8-N-1 UART frame');
  let value = 0;
  for (let i = 0; i < 8; i++) value |= bits[i + 1]! << i;
  return value;
}
export class UartTransmitter {
  #frame: UartFrame | undefined;
  #index = 0;
  get busy(): boolean {
    return this.#frame !== undefined;
  }
  get tx(): number {
    return this.#frame?.[this.#index] ?? 1;
  }
  start(value: number): boolean {
    if (this.busy) return false;
    this.#frame = encodeUartByte(value & 255);
    this.#index = 0;
    return true;
  }
  tick(): void {
    if (this.#frame !== undefined) {
      this.#index++;
      if (this.#index === 10) this.#frame = undefined;
    }
  }
}
