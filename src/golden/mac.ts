import { mask, toSigned } from './math';
export function booth4Mac(a: number, b: number, accumulator = 0, operandWidth = 16): number {
  const resultWidth = operandWidth * 2;
  if (!Number.isInteger(operandWidth) || operandWidth < 2 || operandWidth > 16)
    throw new RangeError('operandWidth must be 2..16');
  const product = toSigned(a, operandWidth) * toSigned(b, operandWidth);
  return (accumulator + product) & mask(resultWidth);
}
export function signedMacValue(result: number, operandWidth = 16): number {
  return toSigned(result, operandWidth * 2);
}
