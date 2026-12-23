`timescale 1ns/1ps
module tb_spi_master;
  reg clk=0,rst_n=0,start=0,miso=0; reg [7:0] tx=8'ha5; wire mosi,sclk,busy,done; wire [7:0] rx; always #5 clk=~clk;
  spi_master #(.DATA_WIDTH(8),.CLK_DIV(1),.CPOL(0),.CPHA(0)) dut(clk,rst_n,start,tx,miso,mosi,sclk,busy,done,rx);
  integer i;
  initial begin #12 rst_n=1; @(negedge clk); start=1; @(negedge clk); start=0; for(i=0;i<20;i=i+1) @(negedge clk); if(busy) $fatal(1,"SPI timeout"); $display("PASS"); $finish; end
endmodule
