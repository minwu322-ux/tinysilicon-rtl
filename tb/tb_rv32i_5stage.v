module tb_rv32i_5stage;
  reg clk=0,rst_n=0; wire [31:0] ia; reg [31:0] instruction=0; wire we; wire [31:0] da,wd; reg [31:0] rd=0; always #5 clk=~clk;
  rv32i_5stage dut(clk,rst_n,ia,instruction,we,da,wd,rd);
  always @* begin case(ia) 0: instruction=32'h00500093; 4: instruction=32'h00308113; default: instruction=0; endcase end
  initial begin #12 rst_n=1; repeat(12) @(negedge clk); if(dut.regs[1]!==5 || dut.regs[2]!==8) $fatal(1,"RV32 arithmetic"); $display("PASS"); $finish; end
endmodule
