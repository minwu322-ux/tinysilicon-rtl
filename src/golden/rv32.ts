export type RvInstruction =
  | { readonly op: 'addi'; readonly rd: number; readonly rs1: number; readonly imm: number }
  | { readonly op: 'add'; readonly rd: number; readonly rs1: number; readonly rs2: number }
  | { readonly op: 'lw'; readonly rd: number; readonly rs1: number; readonly imm: number }
  | { readonly op: 'sw'; readonly rs1: number; readonly rs2: number; readonly imm: number }
  | { readonly op: 'beq'; readonly rs1: number; readonly rs2: number; readonly offset: number };
export interface RvResult {
  readonly registers: readonly number[];
  readonly memory: ReadonlyMap<number, number>;
  readonly retired: number;
  readonly cycles: number;
}
const signedWord = (value: number): number => value | 0;
function registerIndex(index: number): void {
  if (!Number.isInteger(index) || index < 0 || index > 31)
    throw new RangeError('RV32 register index must be 0..31');
}
/** Architectural RV32I subset reference, with a fixed five-stage no-stall latency model. */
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
  while (pc >= 0 && pc < program.length) {
    if (retired >= maxSteps) throw new Error('RV32 execution step limit exceeded');
    const inst = program[pc]!;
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
        registerIndex(inst.rd);
        registerIndex(inst.rs1);
        registerIndex(inst.rs2);
        rd = inst.rd;
        result = signedWord(regs[inst.rs1]! + regs[inst.rs2]!);
        break;
      case 'lw':
        registerIndex(inst.rd);
        registerIndex(inst.rs1);
        rd = inst.rd;
        result = memory.get(signedWord(regs[inst.rs1]! + inst.imm)) ?? 0;
        break;
      case 'sw':
        registerIndex(inst.rs1);
        registerIndex(inst.rs2);
        memory.set(signedWord(regs[inst.rs1]! + inst.imm), regs[inst.rs2]!);
        break;
      case 'beq':
        registerIndex(inst.rs1);
        registerIndex(inst.rs2);
        if (regs[inst.rs1] === regs[inst.rs2]) nextPc = pc + inst.offset;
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
  return { registers: regs, memory, retired, cycles: retired === 0 ? 0 : retired + 4 };
}
