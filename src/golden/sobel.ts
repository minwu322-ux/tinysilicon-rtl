export interface SobelPixel {
  readonly gx: number;
  readonly gy: number;
  readonly magnitude: number;
}
export function sobelAt(image: readonly (readonly number[])[], x: number, y: number): SobelPixel {
  const height = image.length;
  const width = image[0]?.length ?? 0;
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    x < 0 ||
    x >= width ||
    y < 0 ||
    y >= height ||
    image.some((row) => row.length !== width)
  )
    throw new RangeError('invalid image coordinate or ragged image');
  const p = (dx: number, dy: number): number => {
    const row = image[y + dy];
    const value = row?.[x + dx];
    return value ?? 0;
  };
  const gx = -p(-1, -1) + p(1, -1) - 2 * p(-1, 0) + 2 * p(1, 0) - p(-1, 1) + p(1, 1);
  const gy = -p(-1, -1) - 2 * p(0, -1) - p(1, -1) + p(-1, 1) + 2 * p(0, 1) + p(1, 1);
  return { gx, gy, magnitude: Math.min(255, Math.abs(gx) + Math.abs(gy)) };
}
export function sobelImage(image: readonly (readonly number[])[]): SobelPixel[][] {
  if (image.length > 0 && image.some((row) => row.length !== image[0]!.length))
    throw new RangeError('ragged image');
  return image.map((row, y) => row.map((_value, x) => sobelAt(image, x, y)));
}
