`timescale 1ns/1ps
module spi_master #(parameter DATA_WIDTH=8, parameter CLK_DIV=2, parameter CPOL=0, parameter CPHA=0) (
  input wire clk, input wire rst_n, input wire start, input wire [DATA_WIDTH-1:0] tx_data, input wire miso,
  output reg mosi, output reg sclk, output reg busy, output reg done, output reg [DATA_WIDTH-1:0] rx_data
);
  reg [DATA_WIDTH-1:0] tx_shift, rx_shift;
  integer divider, bit_count;
  reg leading_edge;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin mosi<=0; sclk<=CPOL; busy<=0; done<=0; rx_data<=0; tx_shift<=0; rx_shift<=0; divider<=0; bit_count<=0; leading_edge<=1; end
    else begin
      done<=0;
      if (!busy) begin
        sclk<=CPOL;
        if (start) begin busy<=1; tx_shift<=tx_data; rx_shift<=0; bit_count<=0; divider<=0; leading_edge<=1; mosi<=CPHA ? 0 : tx_data[DATA_WIDTH-1]; end
      end else if (divider == CLK_DIV-1) begin
        divider<=0; sclk<=~sclk;
        if (leading_edge) begin
          if (CPHA==0) rx_shift<={rx_shift[DATA_WIDTH-2:0],miso}; else begin tx_shift<=tx_shift<<1; mosi<=tx_shift[DATA_WIDTH-2]; end
          leading_edge<=0;
        end else begin
          if (CPHA==1) rx_shift<={rx_shift[DATA_WIDTH-2:0],miso}; else begin tx_shift<=tx_shift<<1; mosi<=tx_shift[DATA_WIDTH-2]; end
          leading_edge<=1; bit_count<=bit_count+1;
          if (bit_count==DATA_WIDTH-1) begin busy<=0; done<=1; rx_data<=rx_shift; sclk<=CPOL; end
        end
      end else divider<=divider+1;
    end
  end
endmodule
