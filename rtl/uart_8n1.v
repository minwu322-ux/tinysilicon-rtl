`timescale 1ns/1ps
module uart_8n1 #(parameter CLKS_PER_BIT = 16) (
  input wire clk, input wire rst_n,
  input wire tx_start, input wire [7:0] tx_data, output reg tx, output reg tx_busy,
  input wire rx, output reg [7:0] rx_data, output reg rx_valid
);
  localparam IDLE=0, START=1, DATA=2, STOP=3;
  reg [1:0] tx_state, rx_state;
  integer tx_count, rx_count;
  reg [2:0] tx_bit, rx_bit;
  reg [7:0] tx_shift, rx_shift;
  reg rx_sync1, rx_sync2, rx_framing_err;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin rx_sync1 <= 1'b1; rx_sync2 <= 1'b1; end
    else begin rx_sync1 <= rx; rx_sync2 <= rx_sync1; end
  end
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin tx_state<=IDLE; tx<=1; tx_busy<=0; tx_count<=0; tx_bit<=0; tx_shift<=0; end
    else case (tx_state)
      IDLE: begin tx<=1; tx_busy<=0; tx_count<=0; if (tx_start) begin tx_shift<=tx_data; tx<=0; tx_busy<=1; tx_state<=START; end end
      START: if (tx_count == CLKS_PER_BIT-1) begin tx_count<=0; tx_bit<=0; tx<=tx_shift[0]; tx_state<=DATA; end else tx_count<=tx_count+1;
      DATA: if (tx_count == CLKS_PER_BIT-1) begin
        tx_count<=0; if (tx_bit==7) begin tx<=1; tx_state<=STOP; end else begin tx_bit<=tx_bit+1'b1; tx_shift<=tx_shift>>1; tx<=tx_shift[1]; end
      end else tx_count<=tx_count+1;
      STOP: if (tx_count == CLKS_PER_BIT-1) begin tx_count<=0; tx<=1; tx_busy<=0; tx_state<=IDLE; end else tx_count<=tx_count+1;
      default: begin tx_state<=IDLE; tx<=1; tx_busy<=0; end
    endcase
  end
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin rx_state<=IDLE; rx_count<=0; rx_bit<=0; rx_shift<=0; rx_data<=0; rx_valid<=0; rx_framing_err<=1'b0; end
    else begin
      rx_valid<=0;
      rx_framing_err<=1'b0;
      case (rx_state)
        IDLE: if (!rx_sync2) begin rx_count<=0; rx_state<=START; end
        START: if (rx_count == (CLKS_PER_BIT/2)) begin
          if (!rx_sync2) begin rx_count<=0; rx_bit<=0; rx_state<=DATA; end else rx_state<=IDLE;
        end else rx_count<=rx_count+1;
        DATA: if (rx_count == CLKS_PER_BIT-1) begin
          rx_count<=0; rx_shift[rx_bit]<=rx_sync2;
          if (rx_bit==7) rx_state<=STOP; else rx_bit<=rx_bit+1'b1;
        end else rx_count<=rx_count+1;
        STOP: if (rx_count == CLKS_PER_BIT-1) begin
          rx_count<=0; rx_state<=IDLE;
          if (rx_sync2) begin rx_data<=rx_shift; rx_valid<=1; end else rx_framing_err<=1'b1;
        end else rx_count<=rx_count+1;
        default: rx_state<=IDLE;
      endcase
    end
  end
endmodule
