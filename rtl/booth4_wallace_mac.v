`timescale 1ns/1ps
module booth4_wallace_mac #(parameter WIDTH=16) (
  input wire clk, input wire rst_n, input wire enable,
  input wire signed [WIDTH-1:0] operand_a, input wire signed [WIDTH-1:0] operand_b,
  output reg signed [2*WIDTH-1:0] accumulator
);
  function signed [2*WIDTH-1:0] booth_product;
    input signed [WIDTH-1:0] a; input signed [WIDTH-1:0] b;
    reg signed [2*WIDTH-1:0] extended_a, sum;
    reg [2:0] code;
    integer group_index;
    begin
      extended_a = {{WIDTH{a[WIDTH-1]}},a}; sum = 0;
      for (group_index=0; group_index<(WIDTH+1)/2; group_index=group_index+1) begin
        if (group_index==0) code={b[1:0],1'b0};
        else if (2*group_index < WIDTH) code={b[2*group_index+1],b[2*group_index],b[2*group_index-1]};
        else code={b[WIDTH-1],b[WIDTH-1],b[WIDTH-2]};
        case (code)
          3'b001,3'b010: sum=sum+(extended_a <<< (2*group_index));
          3'b011: sum=sum+((extended_a <<< 1) <<< (2*group_index));
          3'b100: sum=sum-((extended_a <<< 1) <<< (2*group_index));
          3'b101,3'b110: sum=sum-(extended_a <<< (2*group_index));
          default: sum=sum;
        endcase
      end
      booth_product=sum;
    end
  endfunction
  wire signed [2*WIDTH-1:0] product = booth_product(operand_a,operand_b);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) accumulator<=0;
    else if (enable) accumulator<=accumulator+product;
  end
endmodule
