`timescale 1ns/1ps
module tb_booth4_wallace_mac;
  reg clk=0,rst_n=0,en=0; reg signed [15:0] a=0,b=0; wire signed [31:0] acc; always #5 clk=~clk;
  booth4_wallace_mac dut(clk,rst_n,en,a,b,acc);
  initial begin #12 rst_n=1; @(negedge clk); a=-17;b=9;en=1; @(negedge clk); en=0; if(acc!==-153) $fatal(1,"MAC mismatch %0d",acc); $display("PASS"); $finish; end
endmodule
