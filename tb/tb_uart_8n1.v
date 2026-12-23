`timescale 1ns/1ps
module tb_uart_8n1;
  reg clk = 0;
  reg rst_n = 0;
  reg start = 0;
  reg rx = 1;
  reg [7:0] tx_data = 0;
  wire tx, busy;
  wire [7:0] rx_data;
  wire valid;
  always #5 clk = ~clk;
  uart_8n1 #(.CLKS_PER_BIT(4)) dut(clk, rst_n, start, tx_data, tx, busy, rx, rx_data, valid);
  integer i;
  reg saw_valid;
  initial begin
    saw_valid = 0;
    #12 rst_n = 1;
    @(negedge clk);
    tx_data = 8'ha5; start = 1;
    @(negedge clk);
    start = 0;
    if (tx !== 1'b0) $fatal(1, "start bit");
    for (i = 0; i < 4; i = i + 1) @(negedge clk);
    if (tx !== 1'b1) $fatal(1, "data bit 0");
    // Drive full 8N1 RX frame (0x3c), catching rx_valid across 2-FF synchronizer latency
    rx = 1'b0;
    repeat (4) @(negedge clk);
    for (i = 0; i < 8; i = i + 1) begin
      rx = (8'h3c >> i) & 1;
      repeat (4) @(negedge clk);
    end
    rx = 1'b1;
    for (i = 0; i < 12; i = i + 1) begin
      @(negedge clk);
      if (valid) saw_valid = 1;
    end
    if (!saw_valid || rx_data !== 8'h3c) $fatal(1, "RX frame valid=%b data=%h", saw_valid, rx_data);
    $display("PASS");
    $finish;
  end
endmodule
