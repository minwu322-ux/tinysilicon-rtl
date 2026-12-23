import { describe, expect, it } from 'vitest';
import {
  AxiLiteRegisterFile,
  AsyncGrayFifo,
  RoundRobinArbiter,
  booth4Mac,
  decodeUartFrame,
  encodeUartByte,
  executeRv32,
  grayDecode,
  grayEncode,
  mask,
  signedMacValue,
  sobelAt,
  sobelImage,
  spiTransfer,
} from '../src/golden';

describe('math helpers', () => {
  it('masks edge widths and round trips Gray values', () => {
    expect(mask(1)).toBe(1);
    expect(mask(32)).toBe(0xffff_ffff);
    expect(() => mask(0)).toThrow(RangeError);
    expect(() => mask(33)).toThrow(RangeError);
    for (let value = 0; value < 4096; value++) expect(grayDecode(grayEncode(value))).toBe(value);
  });
});

describe('AXI4-Lite register file', () => {
  it('pairs independently accepted address and write data and honors byte strobes', () => {
    const bus = new AxiLiteRegisterFile(4, 32);
    bus.tick({ awvalid: true, awaddr: 4 });
    bus.tick({ wvalid: true, wdata: 0x12345678, wstrb: 15 });
    expect(bus.registers[1]).toBe(0x12345678);
    bus.tick({ bready: true });
    bus.tick({ awvalid: true, awaddr: 4 });
    bus.tick({ wvalid: true, wdata: 0x0000aa00, wstrb: 2 });
    expect(bus.registers[1]).toBe(0x1234aa78);
    bus.tick({ arvalid: true, araddr: 4 });
    expect(bus.tick({ rready: true }).rvalid).toBe(true);
  });
  it('reset clears channels and out-of-range accesses are zero/ignored', () => {
    const bus = new AxiLiteRegisterFile(2, 32);
    bus.tick({ awvalid: true, awaddr: 100 });
    bus.tick({ wvalid: true, wdata: 99 });
    expect(bus.registers).toEqual([0, 0]);
    bus.reset();
    expect(bus.tick({ arvalid: true, araddr: 100 }).arready).toBe(true);
    expect(bus.tick({ rready: true }).rdata).toBe(0);
    expect(() => new AxiLiteRegisterFile(1, 7)).toThrow(RangeError);
  });
});

describe('asynchronous Gray FIFO', () => {
  it('respects synchronizer latency, full and empty, and pointer wrap', () => {
    const fifo = new AsyncGrayFifo(2, 8);
    for (let i = 0; i < 4; i++) expect(fifo.writeTick(true, i + 10)).toBe(true);
    expect(fifo.full).toBe(true);
    expect(fifo.writeTick(true, 99)).toBe(false);
    for (let i = 0; i < 4; i++) fifo.readTick(false);
    for (let i = 0; i < 4; i++) expect(fifo.readTick(true)).toBe(i + 10);
    expect(fifo.empty).toBe(true);
    for (let i = 0; i < 4; i++) fifo.writeTick(false);
    for (let i = 0; i < 4; i++) expect(fifo.writeTick(true, 40 + i)).toBe(true);
    for (let i = 0; i < 4; i++) fifo.readTick(false);
    for (let i = 0; i < 4; i++) expect(fifo.readTick(true)).toBe(40 + i);
  });
  it('validates dimensions and leaves pointers still on rejected operations', () => {
    expect(() => new AsyncGrayFifo(1)).toThrow(RangeError);
    const fifo = new AsyncGrayFifo();
    expect(fifo.readTick(true)).toBeUndefined();
    expect(fifo.writeTick(false, 9)).toBe(false);
  });
});

describe('round-robin arbiter', () => {
  it('rotates across persistent contenders, skips inactive requesters, and holds on no request', () => {
    const arbiter = new RoundRobinArbiter(4);
    const grants = Array.from({ length: 8 }, () => arbiter.grant(15));
    expect(grants).toEqual([1, 2, 4, 8, 1, 2, 4, 8]);
    expect(arbiter.grant(0)).toBe(0);
    expect(arbiter.grant(0b1010)).toBe(2);
  });
  it('covers single and 32-requester limits', () => {
    expect(new RoundRobinArbiter(1).grant(1)).toBe(1);
    expect(() => new RoundRobinArbiter(0)).toThrow(RangeError);
    const wide = new RoundRobinArbiter(32);
    expect(wide.grant(0x80000000)).toBe(-2147483648);
  });
});

describe('UART, SPI, and MAC reference behavior', () => {
  it('round trips every UART byte and rejects malformed frames', () => {
    for (let value = 0; value < 256; value++)
      expect(decodeUartFrame(encodeUartByte(value))).toBe(value);
    expect(() => decodeUartFrame([1, 0, 0, 0, 0, 0, 0, 0, 0, 1])).toThrow();
  });
  it('forms MSB-first SPI transfers across modes', () => {
    expect(spiTransfer(0xa5, [1, 0, 1, 0, 0, 1, 0, 1]).received).toBe(0xa5);
    expect(spiTransfer(0xff, [0, 0], 2, 1, 1).sclk).toHaveLength(4);
    expect(() => spiTransfer(0, [], 8)).toThrow(RangeError);
  });
  it('matches signed product and accumulator wrap', () => {
    expect(signedMacValue(booth4Mac(-17, 9, 0, 16), 16)).toBe(-153);
    expect(signedMacValue(booth4Mac(-32768, -1, 7, 16), 16)).toBe(32775);
    expect(() => booth4Mac(1, 2, 0, 1)).toThrow(RangeError);
  });
});

describe('RV32I subset and Sobel', () => {
  it('executes arithmetic, load/store, branch and reports pipeline fill', () => {
    const result = executeRv32([
      { op: 'addi', rd: 1, rs1: 0, imm: 12 },
      { op: 'addi', rd: 2, rs1: 0, imm: 12 },
      { op: 'beq', rs1: 1, rs2: 2, offset: 2 },
      { op: 'addi', rd: 3, rs1: 0, imm: 99 },
      { op: 'sw', rs1: 0, rs2: 1, imm: 8 },
      { op: 'lw', rd: 4, rs1: 0, imm: 8 },
      { op: 'add', rd: 5, rs1: 4, rs2: 2 },
    ]);
    expect(result.registers[3]).toBe(0);
    expect(result.registers[4]).toBe(12);
    expect(result.registers[5]).toBe(24);
    expect(result.memory.get(8)).toBe(12);
    expect(result.cycles).toBe(result.retired + 4);
    expect(() => executeRv32([{ op: 'addi', rd: 32, rs1: 0, imm: 1 }])).toThrow(RangeError);
  });
  it('computes exact Sobel gradients for a ramp and validates ragged images', () => {
    const image = Array.from({ length: 5 }, () => [0, 10, 20, 30, 40]);
    expect(sobelAt(image, 2, 2)).toEqual({ gx: 80, gy: 0, magnitude: 80 });
    expect(sobelImage([[5]])[0]![0]!.magnitude).toBe(0);
    expect(() => sobelImage([[1], [1, 2]])).toThrow(RangeError);
  });
});

describe('RV32I hazard-aware pipeline extensions', () => {
  it('executes full ALU/branch ops and counts load-use stalls and branch flushes', () => {
    const result = executeRv32([
      { op: 'addi', rd: 1, rs1: 0, imm: 10 },
      { op: 'addi', rd: 2, rs1: 0, imm: 3 },
      { op: 'sub', rd: 3, rs1: 1, rs2: 2 },
      { op: 'and', rd: 4, rs1: 1, rs2: 2 },
      { op: 'or', rd: 5, rs1: 1, rs2: 2 },
      { op: 'xor', rd: 6, rs1: 1, rs2: 2 },
      { op: 'sll', rd: 7, rs1: 2, rs2: 2 },
      { op: 'slt', rd: 8, rs1: 2, rs2: 1 },
      { op: 'sw', rs1: 0, rs2: 3, imm: 16 },
      { op: 'lw', rd: 9, rs1: 0, imm: 16 },
      { op: 'add', rd: 10, rs1: 9, rs2: 2 },
      { op: 'bne', rs1: 10, rs2: 0, offset: 2 },
      { op: 'addi', rd: 11, rs1: 0, imm: 99 },
    ]);
    expect(result.registers[3]).toBe(7);
    expect(result.registers[4]).toBe(2);
    expect(result.registers[5]).toBe(11);
    expect(result.registers[6]).toBe(9);
    expect(result.registers[7]).toBe(24);
    expect(result.registers[8]).toBe(1);
    expect(result.registers[10]).toBe(10);
    expect(result.registers[11]).toBe(0);
    expect(result.stalls).toBe(1);
    expect(result.flushes).toBe(1);
    expect(result.pipelineCycles).toBe(result.retired + 4 + 1 + 2);
  });
});

describe('RV32I JAL/JALR subroutine call & return', () => {
  it('calls a subroutine with jal, returns with jalr, and tracks flush cycles', () => {
    const res = executeRv32([
      { op: 'addi', rd: 10, rs1: 0, imm: 15 }, // 0: arg = 15
      { op: 'jal', rd: 1, offset: 2 },          // 1: call fn@3, ra = 2
      { op: 'beq', rs1: 0, rs2: 0, offset: 5 }, // 2: jump to end
      { op: 'addi', rd: 11, rs1: 10, imm: 27 }, // 3: fn: a1 = a0 + 27 = 42
      { op: 'jalr', rd: 0, rs1: 1, imm: 0 },    // 4: ret
    ]);
    expect(res.registers[11]).toBe(42);
    expect(res.registers[1]).toBe(2);
    expect(res.flushes).toBe(3);
  });
});
