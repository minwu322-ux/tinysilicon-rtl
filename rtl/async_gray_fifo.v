`timescale 1ns/1ps
module async_gray_fifo #(
  parameter DATA_WIDTH = 8, ADDR_WIDTH = 3
) (
  input wire wr_clk, input wire wr_rst_n, input wire wr_en, input wire [DATA_WIDTH-1:0] wr_data, output wire full,
  input wire rd_clk, input wire rd_rst_n, input wire rd_en, output reg [DATA_WIDTH-1:0] rd_data, output wire empty
);
  localparam PTR_WIDTH = ADDR_WIDTH + 1;
  reg [DATA_WIDTH-1:0] mem [0:(1<<ADDR_WIDTH)-1];
  reg [PTR_WIDTH-1:0] wbin, wgray, rbin, rgray;
  reg [PTR_WIDTH-1:0] rgray_w1, rgray_w2, wgray_r1, wgray_r2;
  wire [PTR_WIDTH-1:0] wbin_next = wbin + (wr_en && !full);
  wire [PTR_WIDTH-1:0] rbin_next = rbin + (rd_en && !empty);
  wire [PTR_WIDTH-1:0] wgray_next = (wbin_next >> 1) ^ wbin_next;
  wire [PTR_WIDTH-1:0] rgray_next = (rbin_next >> 1) ^ rbin_next;
  assign full = (wgray == {~rgray_w2[PTR_WIDTH-1:PTR_WIDTH-2], rgray_w2[PTR_WIDTH-3:0]});
  assign empty = (rgray == wgray_r2);
  always @(posedge wr_clk or negedge wr_rst_n) begin
    if (!wr_rst_n) begin wbin <= 0; wgray <= 0; rgray_w1 <= 0; rgray_w2 <= 0; end
    else begin
      rgray_w1 <= rgray; rgray_w2 <= rgray_w1;
      if (wr_en && !full) begin mem[wbin[ADDR_WIDTH-1:0]] <= wr_data; wbin <= wbin_next; wgray <= wgray_next; end
    end
  end
  always @(posedge rd_clk or negedge rd_rst_n) begin
    if (!rd_rst_n) begin rbin <= 0; rgray <= 0; wgray_r1 <= 0; wgray_r2 <= 0; rd_data <= 0; end
    else begin
      wgray_r1 <= wgray; wgray_r2 <= wgray_r1;
      if (rd_en && !empty) begin rd_data <= mem[rbin[ADDR_WIDTH-1:0]]; rbin <= rbin_next; rgray <= rgray_next; end
    end
  end
endmodule
