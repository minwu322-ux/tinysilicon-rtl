`timescale 1ns/1ps
module round_robin_arbiter #(parameter N = 4, parameter INDEX_WIDTH = 2) (
  input wire clk, input wire rst_n, input wire [N-1:0] request, input wire advance, output reg [N-1:0] grant
);
  reg [INDEX_WIDTH-1:0] cursor;
  integer offset, candidate;
  reg found;
  always @* begin
    grant = {N{1'b0}}; found = 0; candidate = 0;
    for (offset = 0; offset < N; offset = offset + 1) begin
      candidate = (cursor + offset >= N) ? (cursor + offset - N) : (cursor + offset);
      grant[candidate] = (!found && request[candidate]) ? 1'b1 : grant[candidate];
      found = (!found && request[candidate]) ? 1'b1 : found;
    end
  end
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      cursor <= 0;
    end else if (advance && grant != {N{1'b0}}) begin
      for (offset = 0; offset < N; offset = offset + 1) begin
        if (grant[offset]) begin
          if (offset == N-1) cursor <= 0;
          else cursor <= offset + 1;
        end
      end
    end
  end
endmodule
