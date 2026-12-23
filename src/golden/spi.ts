export interface SpiTrace {
  readonly mosi: readonly number[];
  readonly sclk: readonly number[];
  readonly received: number;
}
export function spiTransfer(
  tx: number,
  sampledMiso: readonly number[],
  width = 8,
  cpol = 0,
  cpha = 0,
): SpiTrace {
  if (
    !Number.isInteger(width) ||
    width < 1 ||
    width > 32 ||
    (cpol !== 0 && cpol !== 1) ||
    (cpha !== 0 && cpha !== 1) ||
    sampledMiso.length !== width ||
    sampledMiso.some((v) => v !== 0 && v !== 1)
  )
    throw new RangeError('invalid SPI transaction');
  const mosi: number[] = [];
  const sclk: number[] = [];
  let received = 0;
  for (let bit = width - 1; bit >= 0; bit--) {
    mosi.push((tx >>> bit) & 1);
    const first = cpha === 0 ? 1 - cpol : cpol;
    sclk.push(first, 1 - first);
    received = (received << 1) | sampledMiso[width - bit - 1]!;
  }
  return { mosi, sclk, received: width === 32 ? received >>> 0 : received & (2 ** width - 1) };
}
