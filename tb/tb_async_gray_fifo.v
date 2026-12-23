`timescale 1ns/1ps
module tb_async_gray_fifo;
  reg wc=0,rc=0,wrst=0,rrst=0,we=0,re=0; reg [7:0] wd=0; wire [7:0] rd; wire full,empty;
  always #5 wc=~wc; always #7 rc=~rc;
  async_gray_fifo #(.DATA_WIDTH(8),.ADDR_WIDTH(2)) dut(wc,wrst,we,wd,full,rc,rrst,re,rd,empty);
  integer i;
  initial begin #20 wrst=1; rrst=1; repeat(3) @(negedge wc); for(i=0;i<4;i=i+1) begin we=1; wd=i+8'h40; @(negedge wc); end we=0; repeat(5) @(negedge rc); if(!full) $fatal(1,"expected full");
    for(i=0;i<4;i=i+1) begin re=1; @(negedge rc); if(rd!==i+8'h40) $fatal(1,"FIFO order"); end re=0; repeat(4) @(negedge rc); if(!empty) $fatal(1,"expected empty"); $display("PASS"); $finish; end
endmodule
