`timescale 1ns/1ps
module tb_rv32i_5stage;
  reg clk = 0;
  reg rst_n = 0;
  wire [31:0] ia;
  reg [31:0] instruction = 0;
  wire we;
  wire [31:0] da, wd;
  reg [31:0] dmem [0:15];
  wire [31:0] rd = dmem[da[5:2]];
  integer k;
  always #5 clk = ~clk;
  rv32i_5stage dut(clk, rst_n, ia, instruction, we, da, wd, rd);
  always @(posedge clk) begin
    if (!rst_n) begin
      for (k = 0; k < 16; k = k + 1) dmem[k] <= 32'd0;
    end else if (we) begin
      dmem[da[5:2]] <= wd;
    end
  end
  always @* begin
    case (ia)
      32'd0:  instruction = 32'h00500093; // addi x1, x0, 5
      32'd4:  instruction = 32'h00308113; // addi x2, x1, 3     (fwd -> 8)
      32'd8:  instruction = 32'h401101b3; // sub  x3, x2, x1    (fwd -> 3)
      32'd12: instruction = 32'h00202023; // sw   x2, 0(x0)     (dmem[0] <= 8)
      32'd16: instruction = 32'h00002303; // lw   x6, 0(x0)     (x6 <= 8)
      32'd20: instruction = 32'h003303b3; // add  x7, x6, x3    (load-use stall! -> 11)
      32'd24: instruction = 32'h008002ef; // jal  x5, +8        (x5 <= 28, jump 32)
      32'd28: instruction = 32'h06300213; // addi x4, x0, 99    (flushed!)
      32'd32: instruction = 32'h00138413; // addi x8, x7, 1     (x8 <= 12)
      32'd36: instruction = 32'h01028067; // jalr x0, x5, 16    (jump 28+16=44)
      32'd40: instruction = 32'h04d00493; // addi x9, x0, 77    (flushed!)
      32'd44: instruction = 32'h01e40513; // addi x10, x8, 30   (x10 <= 42)
      default: instruction = 32'h00000013; // nop
    endcase
  end
  initial begin
    #12 rst_n = 1;
    repeat (26) @(negedge clk);
    if (dut.regs[1] !== 32'd5)  $fatal(1, "x1 expected 5 got %0d", dut.regs[1]);
    if (dut.regs[2] !== 32'd8)  $fatal(1, "x2 expected 8 got %0d", dut.regs[2]);
    if (dut.regs[3] !== 32'd3)  $fatal(1, "x3 expected 3 got %0d", dut.regs[3]);
    if (dut.regs[4] !== 32'd0)  $fatal(1, "x4 flushed expected 0 got %0d", dut.regs[4]);
    if (dut.regs[5] !== 32'd28) $fatal(1, "x5 link expected 28 got %0d", dut.regs[5]);
    if (dut.regs[6] !== 32'd8)  $fatal(1, "x6 load expected 8 got %0d", dut.regs[6]);
    if (dut.regs[7] !== 32'd11) $fatal(1, "x7 load-use expected 11 got %0d", dut.regs[7]);
    if (dut.regs[8] !== 32'd12) $fatal(1, "x8 expected 12 got %0d", dut.regs[8]);
    if (dut.regs[9] !== 32'd0)  $fatal(1, "x9 flushed expected 0 got %0d", dut.regs[9]);
    if (dut.regs[10] !== 32'd42) $fatal(1, "x10 jalr target expected 42 got %0d", dut.regs[10]);
    $display("PASS");
    $finish;
  end
endmodule
