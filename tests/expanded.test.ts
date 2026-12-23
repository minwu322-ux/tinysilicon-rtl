import { describe, expect, it } from 'vitest';
import {
  AxiLiteRegisterFile,
  AsyncGrayFifo,
  RoundRobinArbiter,
  booth4Mac,
  decodeUartFrame,
  encodeUartByte,
  executeRv32,
  signedMacValue,
  sobelAt,
  spiTransfer,
} from '../src/golden';

describe('expanded cycle and boundary coverage', () => {
  for (let i = 0; i < 12; i++)
    it(`AXI independent channel ordering / strobe case ${i}`, () => {
      const bus = new AxiLiteRegisterFile(4, 32);
      const word = (0x12345678 ^ (i * 0x01010101)) >>> 0;
      if (i % 2 === 0) {
        bus.tick({ awvalid: true, awaddr: 0 });
        bus.tick({ wvalid: true, wdata: word, wstrb: i % 16 });
      } else {
        bus.tick({ wvalid: true, wdata: word, wstrb: i % 16 });
        bus.tick({ awvalid: true, awaddr: 0 });
      }
      expect(bus.registers[0]).toBe(
        (word &
          Array.from({ length: 4 }, (_, b) => ((i % 16) & (1 << b) ? 255 << (b * 8) : 0)).reduce(
            (a, b) => a | b,
            0,
          )) >>>
          0,
      );
    });
  for (let i = 0; i < 12; i++)
    it(`FIFO ordered transfer / wrap pattern ${i}`, () => {
      const fifo = new AsyncGrayFifo(2, 8);
      const count = 1 + (i % 4);
      for (let n = 0; n < count; n++) expect(fifo.writeTick(true, (i * 31 + n) & 255)).toBe(true);
      for (let n = 0; n < 3; n++) fifo.readTick(false);
      for (let n = 0; n < count; n++) expect(fifo.readTick(true)).toBe((i * 31 + n) & 255);
      expect(fifo.readTick(true)).toBeUndefined();
    });
  for (let i = 0; i < 10; i++)
    it(`arbiter persistent contention rotates fairly ${i}`, () => {
      const n = 2 + (i % 7),
        arb = new RoundRobinArbiter(n),
        seen = new Set<number>();
      for (let k = 0; k < n; k++) {
        const grant = arb.grant(2 ** n - 1);
        expect(grant).toBeGreaterThan(0);
        seen.add(grant);
      }
      expect(seen.size).toBe(n);
    });
  for (let i = 0; i < 10; i++)
    it(`UART complete byte framing ${i}`, () => {
      const value = (i * 29) & 255;
      const frame = encodeUartByte(value);
      expect(decodeUartFrame(frame)).toBe(value);
      expect(frame[0]).toBe(0);
      expect(frame[9]).toBe(1);
    });
  for (let i = 0; i < 8; i++)
    it(`SPI CPOL/CPHA edge trace mode ${i}`, () => {
      const cpol = i & 1,
        cpha = (i >> 1) & 1,
        width = 2 + (i % 7),
        tx = (0xa5 + i) & 255;
      const rx = Array.from({ length: width }, (_, b) => (i + b) & 1);
      const trace = spiTransfer(tx, rx, width, cpol, cpha);
      expect(trace.sclk).toHaveLength(width * 2);
      expect(trace.sclk[0]).toBe(cpha ? cpol : 1 - cpol);
      expect(trace.received).toBe(rx.reduce((a, b) => (a << 1) | b, 0));
    });
  for (let i = 0; i < 10; i++)
    it(`RV32 dependent arithmetic and memory sequence ${i}`, () => {
      const value = i * 137 - 500;
      const r = executeRv32([
        { op: 'addi', rd: 1, rs1: 0, imm: value },
        { op: 'sw', rs1: 0, rs2: 1, imm: 4 },
        { op: 'lw', rd: 2, rs1: 0, imm: 4 },
        { op: 'add', rd: 3, rs1: 1, rs2: 2 },
      ]);
      expect(r.registers[3]).toBe(value * 2);
      expect(r.memory.get(4)).toBe(value);
    });
  for (let i = 0; i < 10; i++)
    it(`Booth signed / unsigned-bit-pattern edge ${i}`, () => {
      const width = 4 + (i % 13),
        min = -(2 ** (width - 1)),
        max = 2 ** (width - 1) - 1;
      const a = i % 2 ? min : max,
        b = i % 3 ? -1 : 1;
      expect(signedMacValue(booth4Mac(a, b, 0, width), width)).toBe(a * b);
    });
  for (let i = 0; i < 8; i++)
    it(`Sobel horizontal ramp and borders ${i}`, () => {
      const image = Array.from({ length: 5 }, () => Array.from({ length: 5 }, (_, x) => x * i * 3));
      expect(sobelAt(image, 2, 2).gy).toBe(0);
      expect(sobelAt(image, 0, 0).magnitude).toBeGreaterThanOrEqual(0);
    });
});
