import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lintVerilog } from '../src/lint/verilogLint';

describe('Verilog-2001 lint rules', () => {
  it('lints all eight RTL cores without errors', () => {
    const dir = join(process.cwd(), 'rtl');
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.v'))) {
      const result = lintVerilog(readFileSync(join(dir, file), 'utf8'));
      expect(result.diagnostics, file).toEqual([]);
    }
  });
  it('finds module and begin/end imbalance', () => {
    expect(lintVerilog('module x; begin endmodule').diagnostics.map((d) => d.rule)).toContain(
      'module-balance',
    );
    expect(lintVerilog('module x; begin endmodule').diagnostics.map((d) => d.rule)).toContain(
      'begin-end-balance',
    );
  });
  it('finds blocking sequential assignment and nonblocking combinational assignment', () => {
    expect(
      lintVerilog('module x; always @(posedge clk) begin q = d; end endmodule').diagnostics.map(
        (d) => d.rule,
      ),
    ).toContain('sequential-nonblocking');
    expect(
      lintVerilog('module x; always @* begin q <= d; end endmodule').diagnostics.map((d) => d.rule),
    ).toContain('combinational-blocking');
  });
  it('finds missing case default, reset polarity, and latch risk', () => {
    const result = lintVerilog(
      'module x; always @* begin if (sel) q = d; case (sel) 1: q = d; endcase end endmodule',
    );
    expect(result.diagnostics.map((d) => d.rule)).toEqual(
      expect.arrayContaining(['case-default', 'latch-risk']),
    );
    expect(
      lintVerilog(
        'module x(input wire rst_n); always @(posedge clk or negedge rst_n) begin if (rst_n) q <= d; end endmodule',
      ).diagnostics.map((d) => d.rule),
    ).toContain('reset-polarity');
  });
  for (let i = 0; i < 10; i++)
    it(`returns deterministic scores for clean modules ${i}`, () => {
      const src = `module m${i}(input wire clk, input wire d, output reg q); always @(posedge clk) begin q <= d; end endmodule`;
      expect(lintVerilog(src)).toEqual(lintVerilog(src));
    });
});
