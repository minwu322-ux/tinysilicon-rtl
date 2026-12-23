`timescale 1ns/1ps
module axi_lite_regfile #(
  parameter ADDR_WIDTH = 8, DATA_WIDTH = 32, NUM_REGS = 8
) (
  input wire ACLK, input wire ARESETN,
  input wire [ADDR_WIDTH-1:0] S_AXI_AWADDR, input wire S_AXI_AWVALID, output wire S_AXI_AWREADY,
  input wire [DATA_WIDTH-1:0] S_AXI_WDATA, input wire [DATA_WIDTH/8-1:0] S_AXI_WSTRB, input wire S_AXI_WVALID, output wire S_AXI_WREADY,
  output reg [1:0] S_AXI_BRESP, output reg S_AXI_BVALID, input wire S_AXI_BREADY,
  input wire [ADDR_WIDTH-1:0] S_AXI_ARADDR, input wire S_AXI_ARVALID, output wire S_AXI_ARREADY,
  output reg [DATA_WIDTH-1:0] S_AXI_RDATA, output reg [1:0] S_AXI_RRESP, output reg S_AXI_RVALID, input wire S_AXI_RREADY
);
  reg [ADDR_WIDTH-1:0] awaddr_reg;
  reg [DATA_WIDTH-1:0] wdata_reg;
  reg [DATA_WIDTH/8-1:0] wstrb_reg;
  reg aw_pending, w_pending;
  reg [DATA_WIDTH-1:0] regs [0:NUM_REGS-1];
  integer i, lane;
  wire [31:0] read_index = S_AXI_ARADDR / (DATA_WIDTH/8);
  wire [31:0] write_index = awaddr_reg / (DATA_WIDTH/8);
  assign S_AXI_AWREADY = ARESETN && !aw_pending && !S_AXI_BVALID;
  assign S_AXI_WREADY = ARESETN && !w_pending && !S_AXI_BVALID;
  assign S_AXI_ARREADY = ARESETN && !S_AXI_RVALID;
  always @(posedge ACLK or negedge ARESETN) begin
    if (!ARESETN) begin
      awaddr_reg <= 0; wdata_reg <= 0; wstrb_reg <= 0; aw_pending <= 0; w_pending <= 0;
      S_AXI_BRESP <= 0; S_AXI_BVALID <= 0; S_AXI_RDATA <= 0; S_AXI_RRESP <= 0; S_AXI_RVALID <= 0;
      for (i = 0; i < NUM_REGS; i = i + 1) regs[i] <= 0;
    end else begin
      if (S_AXI_AWREADY && S_AXI_AWVALID) begin awaddr_reg <= S_AXI_AWADDR; aw_pending <= 1; end
      if (S_AXI_WREADY && S_AXI_WVALID) begin wdata_reg <= S_AXI_WDATA; wstrb_reg <= S_AXI_WSTRB; w_pending <= 1; end
      if (!S_AXI_BVALID && aw_pending && w_pending) begin
        if (write_index < NUM_REGS) for (lane = 0; lane < DATA_WIDTH/8; lane = lane + 1)
          if (wstrb_reg[lane]) regs[write_index][lane*8 +: 8] <= wdata_reg[lane*8 +: 8];
        aw_pending <= 0; w_pending <= 0;
        S_AXI_BRESP <= (write_index < NUM_REGS) ? 2'b00 : 2'b10;
        S_AXI_BVALID <= 1;
      end
      if (S_AXI_BVALID && S_AXI_BREADY) S_AXI_BVALID <= 0;
      if (S_AXI_ARREADY && S_AXI_ARVALID) begin
        S_AXI_RDATA <= (read_index < NUM_REGS) ? regs[read_index] : {DATA_WIDTH{1'b0}};
        S_AXI_RRESP <= (read_index < NUM_REGS) ? 2'b00 : 2'b10;
        S_AXI_RVALID <= 1;
      end else if (S_AXI_RVALID && S_AXI_RREADY) S_AXI_RVALID <= 0;
    end
  end
endmodule
