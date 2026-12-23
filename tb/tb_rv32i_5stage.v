`timescale 1ns/1ps
module tb_rv32i_5stage;
  reg clk = 0;
  reg rst_n = 0;
  wire [31:0] ia;
  reg [31:0] instruction = 0;
  wire we;
  wire [31:0] da, wd;
  reg [31:0] rd = 0;
  always #5 clk = ~clk;
  rv32i_5stage dut(clk, rst_n, ia, instruction, we, da, wd, rd);
  always @* begin
    case (ia)
      32'd0:  instruction = 32'h00500093; // addi x1, x0, 5
      32'd4:  instruction = 32'h00308113; // addi x2, x1, 3  (RAW fwd -> 8)
      32'd8:  instruction = 32'h401101b3; // sub  x3, x2, x1 (EX/MEM + MEM/WB fwd -> 3)
      32'd12: instruction = 32'h008002ef; // jal  x5, +8     (link x5 <= 16, flush)
      32'd16: instruction = 32'h06300213; // addi x4, x0, 99 (flushed!)
      default: instruction = 32'h00000013; // nop
    endcase
  end
  initial begin
    #12 rst_n = 1;
    repeat (14) @(negedge clk);
    if (dut.regs[1] !== 32'd5)  $fatal(1, "x1 expected 5 got %0d", dut.regs[1]);
    if (dut.regs[2] !== 32'd8)  $fatal(1, "x2 expected 8 got %0d", dut.regs[2]);
    if (dut.regs[3] !== 32'd3)  $fatal(1, "x3 expected 3 got %0d", dut.regs[3]);
    if (dut.regs[4] !== 32'd0)  $fatal(1, "x4 should be flushed got %0d", dut.regs[4]);
    if (dut.regs[5] !== 32'd16) $fatal(1, "x5 link expected 16 got %0d", dut.regs[5]);
    $display("PASS");
    $finish;
  end
endmodule
