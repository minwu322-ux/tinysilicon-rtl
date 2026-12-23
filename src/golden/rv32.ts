export type RvInstruction =
  | { readonly op: 'addi'; readonly rd: number; readonly rs1: number; readonly imm: number }
  | { readonly op: 'add'; readonly rd: number; readonly rs1: number; readonly rs2: number }
  | { readonly op: 'sub'; readonly rd: number; readonly rs1: number; readonly rs2: number }
  | { readonly op: 'and'; readonly rd: number; readonly rs1: number; readonly rs2: number }
  | { readonly op: 'or'; readonly rd: number; readonly rs1: number; readonly rs2: number }
  | { readonly op: 'xor'; readonly rd: number; readonly rs1: number; readonly rs2: number }
  | { readonly op: 'sll'; readonly rd: number; readonly rs1: number; readonly rs2: number }
  | { readonly op: 'srl'; readonly rd: number; readonly rs1: number; readonly rs2: number }
  | { readonly op: 'sra'; readonly rd: number; readonly rs1: number; readonly rs2: number }
  | { readonly op: 'slt'; readonly rd: number; readonly rs1: number; readonly rs2: number }
  | { readonly op: 'lw'; readonly rd: number; readonly rs1: number; readonly imm: number }
  | { readonly op: 'sw'; readonly rs1: number; readonly rs2: number; readonly imm: number }
  | { readonly op: 'beq'; readonly rs1: number; readonly rs2: number; readonly offset: number }
  | { readonly op: 'bne'; readonly rs1: number; readonly rs2: number; readonly offset: number }
  | { readonly op: 'blt'; readonly rs1: number; readonly rs2: number; readonly offset: number }
  | { readonly op: 'bge'; readonly rs1: number; readonly rs2: number; readonly offset: number }
  | { readonly op: 'jal'; readonly rd: number; readonly offset: number }
  | { readonly op: 'jalr'; readonly rd: number; readonly rs1: number; readonly imm: number };

export interface RvResult {
  readonly registers: readonly number[];
  readonly memory: ReadonlyMap<number, number>;
  readonly retired: number;
  readonly cycles: number;
  readonly stalls: number;
  readonly flushes: number;
  readonly pipelineCycles: number;
}

const signedWord = (value: number): number => value | 0;
function registerIndex(index: number): void {
  if (!Number.isInteger(index) || index < 0 || index > 31)
    throw new RangeError('RV32 register index must be 0..31');
}

function usesRegister(inst: RvInstruction, reg: number): boolean {
  if (reg === 0) return false;
  if ('rs1' in inst && inst.rs1 === reg) return true;
  if ('rs2' in inst && inst.rs2 === reg) return true;
  return false;
}

/**
 * Architectural RV32I reference model.
 * `cycles` reports ideal 5-stage pipeline latency (retired + 4), while
 * `stalls`, `flushes`, and `pipelineCycles` model load-use stalls (+1) and
 * taken-branch flushes (+2).
 */
export function executeRv32(
  program: readonly RvInstruction[],
  initial: readonly number[] = Array<number>(32).fill(0),
  initialMemory: ReadonlyMap<number, number> = new Map(),
  maxSteps = 10000,
): RvResult {
  if (initial.length !== 32 || !Number.isInteger(maxSteps) || maxSteps < 1)
    throw new RangeError('invalid RV32 initial state');
  const regs = initial.map(signedWord);
  regs[0] = 0;
  const memory = new Map(initialMemory);
  let pc = 0;
  let retired = 0;
  let stalls = 0;
  let flushes = 0;
  let prevLoadRd = 0;

  while (pc >= 0 && pc < program.length) {
    if (retired >= maxSteps) throw new Error('RV32 execution step limit exceeded');
    const inst = program[pc]!;
    if (prevLoadRd !== 0 && usesRegister(inst, prevLoadRd)) stalls++;
    prevLoadRd = 0;

    let nextPc = pc + 1;
    let rd = -1;
    let result = 0;
    switch (inst.op) {
      case 'addi':
        registerIndex(inst.rd);
        registerIndex(inst.rs1);
        rd = inst.rd;
        result = signedWord(regs[inst.rs1]! + inst.imm);
        break;
      case 'add':
      case 'sub':
      case 'and':
      case 'or':
      case 'xor':
      case 'sll':
      case 'srl':
      case 'sra':
      case 'slt': {
        registerIndex(inst.rd);
        registerIndex(inst.rs1);
        registerIndex(inst.rs2);
        const a = regs[inst.rs1]!;
        const b = regs[inst.rs2]!;
        const sh = b & 31;
        rd = inst.rd;
        result =
          inst.op === 'add'
            ? signedWord(a + b)
            : inst.op === 'sub'
              ? signedWord(a - b)
              : inst.op === 'and'
                ? signedWord(a & b)
                : inst.op === 'or'
                  ? signedWord(a | b)
                  : inst.op === 'xor'
                    ? signedWord(a ^ b)
                    : inst.op === 'sll'
                      ? signedWord(a << sh)
                      : inst.op === 'srl'
                        ? signedWord(a >>> sh)
                        : inst.op === 'sra'
                          ? signedWord(a >> sh)
                          : a < b
                            ? 1
                            : 0;
        break;
      }
      case 'lw':
        registerIndex(inst.rd);
        registerIndex(inst.rs1);
        rd = inst.rd;
        prevLoadRd = inst.rd;
        result = memory.get(signedWord(regs[inst.rs1]! + inst.imm)) ?? 0;
        break;
      case 'sw':
        registerIndex(inst.rs1);
        registerIndex(inst.rs2);
        memory.set(signedWord(regs[inst.rs1]! + inst.imm), regs[inst.rs2]!);
        break;
      case 'beq':
      case 'bne':
      case 'blt':
      case 'bge': {
        registerIndex(inst.rs1);
        registerIndex(inst.rs2);
        const a = regs[inst.rs1]!;
        const b = regs[inst.rs2]!;
        const taken =
          inst.op === 'beq'
            ? a === b
            : inst.op === 'bne'
              ? a !== b
              : inst.op === 'blt'
                ? a < b
                : a >= b;
        if (taken) {
          nextPc = pc + inst.offset;
          flushes++;
          prevLoadRd = 0;
        }
        break;
      }
      case 'jal':
        registerIndex(inst.rd);
        rd = inst.rd;
        result = pc + 1;
        nextPc = pc + inst.offset;
        flushes++;
        prevLoadRd = 0;
        break;
      case 'jalr':
        registerIndex(inst.rd);
        registerIndex(inst.rs1);
        rd = inst.rd;
        result = pc + 1;
        nextPc = signedWord(regs[inst.rs1]! + inst.imm);
        flushes++;
        prevLoadRd = 0;
        break;
      default: {
        const neverInst: never = inst;
        throw new Error(`unsupported instruction ${String(neverInst)}`);
      }
    }
    if (rd > 0) regs[rd] = result;
    regs[0] = 0;
    pc = nextPc;
    retired++;
  }
  const cycles = retired === 0 ? 0 : retired + 4;
  return {
    registers: regs,
    memory,
    retired,
    cycles,
    stalls,
    flushes,
    pipelineCycles: retired === 0 ? 0 : cycles + stalls + flushes * 2,
  };
}
