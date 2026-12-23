module tb_uart_8n1;
  reg clk=0,rst_n=0,start=0,rx=1; reg [7:0] tx_data=0; wire tx,busy; wire [7:0] rx_data; wire valid; always #5 clk=~clk;
  uart_8n1 #(.CLKS_PER_BIT(4)) dut(clk,rst_n,start,tx_data,tx,busy,rx,rx_data,valid);
  integer i;
  initial begin #12 rst_n=1; @(negedge clk); tx_data=8'ha5; start=1; @(negedge clk); start=0; if(tx!==0) $fatal(1,"start bit");
    for(i=0;i<4;i=i+1) @(negedge clk); if(tx!==1) $fatal(1,"data bit 0");
    rx=0; repeat(5) @(negedge clk); for(i=0;i<8;i=i+1) begin rx=(8'h3c >> i)&1; repeat(4) @(negedge clk); end rx=1; repeat(5) @(negedge clk);
    if(!valid && rx_data!==8'h3c) $fatal(1,"RX frame"); $display("PASS"); $finish; end
endmodule
