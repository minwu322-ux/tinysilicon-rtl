export function mask(width: number): number {
  if (!Number.isInteger(width) || width < 1 || width > 32)
    throw new RangeError('width must be an integer from 1 to 32');
  return width === 32 ? 0xffff_ffff : 2 ** width - 1;
}

export function toSigned(value: number, width: number): number {
  const unsigned = value & mask(width);
  const sign = 2 ** (width - 1);
  return unsigned >= sign ? unsigned - 2 ** width : unsigned;
}

export function grayEncode(binary: number): number {
  return (binary ^ (binary >>> 1)) >>> 0;
}

export function grayDecode(gray: number): number {
  let value = gray >>> 0;
  for (let shift = value >>> 1; shift !== 0; shift >>>= 1) value ^= shift;
  return value >>> 0;
}
