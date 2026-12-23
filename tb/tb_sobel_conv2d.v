`timescale 1ns/1ps
module tb_sobel_conv2d;
  reg clk = 0;
  reg rst_n = 0;
  reg valid = 0;
  reg [7:0] pixel = 0;
  wire ev;
  wire signed [10:0] gx, gy;
  always #5 clk = ~clk;
  sobel_conv2d #(.IMAGE_WIDTH(4)) dut(clk, rst_n, valid, pixel, ev, gx, gy);
  integer i;
  reg saw_edge;
  reg signed [10:0] last_gx;
  initial begin
    saw_edge = 0;
    last_gx = 0;
    #12 rst_n = 1;
    for (i = 0; i < 16; i = i + 1) begin
      @(negedge clk);
      valid = 1;
      pixel = (i % 4) * 20;
      if (ev) begin
        saw_edge = 1;
        last_gx = gx;
      end
    end
    @(negedge clk);
    valid = 0;
    if (ev) begin
      saw_edge = 1;
      last_gx = gx;
    end
    if (!saw_edge || last_gx == 0) $fatal(1, "Sobel expected non-zero gradient, saw=%b gx=%0d", saw_edge, last_gx);
    $display("PASS");
    $finish;
  end
endmodule
