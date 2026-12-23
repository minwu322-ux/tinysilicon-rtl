`timescale 1ns/1ps
module tb_round_robin_arbiter;
  reg clk=0,rst_n=0,advance=0; reg [3:0] request=4'b1111; wire [3:0] grant; always #5 clk=~clk;
  round_robin_arbiter #(.N(4),.INDEX_WIDTH(2)) dut(clk,rst_n,request,advance,grant);
  integer i;
  initial begin #12 rst_n=1; for(i=0;i<8;i=i+1) begin #1; if(grant!==(4'b0001 << (i%4))) $fatal(1,"fairness %0d grant %b",i,grant); advance=1; @(negedge clk); advance=0; end $display("PASS"); $finish; end
endmodule
