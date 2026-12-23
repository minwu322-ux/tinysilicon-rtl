module tb_axi_lite_regfile;
  reg clk=0, rst_n=0; always #5 clk=~clk;
  reg [7:0] awaddr=0, araddr=0; reg awvalid=0,wvalid=0,bready=0,arvalid=0,rready=0;
  reg [31:0] wdata=0; reg [3:0] wstrb=4'hf; wire awready,wready,bvalid,arready,rvalid; wire [31:0] rdata; wire [1:0] bresp,rresp;
  axi_lite_regfile dut(clk,rst_n,awaddr,awvalid,awready,wdata,wstrb,wvalid,wready,bresp,bvalid,bready,araddr,arvalid,arready,rdata,rresp,rvalid,rready);
  initial begin
    #12 rst_n=1; @(negedge clk); awaddr=4; awvalid=1; wvalid=1; wdata=32'hcafe1234;
    @(negedge clk); awvalid=0; wvalid=0; repeat(2) @(negedge clk); bready=1; @(negedge clk); bready=0;
    araddr=4; arvalid=1; @(negedge clk); arvalid=0; #1; if (!rvalid || rdata!==32'hcafe1234) $fatal(1,"AXI readback");
    $display("PASS"); $finish;
  end
endmodule
