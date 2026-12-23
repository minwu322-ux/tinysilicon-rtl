`timescale 1ns/1ps
module sobel_conv2d #(parameter IMAGE_WIDTH=16) (
  input wire clk, input wire rst_n, input wire pixel_valid, input wire [7:0] pixel,
  output reg edge_valid, output reg signed [10:0] gradient_x, output reg signed [10:0] gradient_y
);
  reg [7:0] line_previous [0:IMAGE_WIDTH-1];
  reg [7:0] line_older [0:IMAGE_WIDTH-1];
  integer x_count, y_count, i;
  reg [7:0] top_left, top_mid, mid_left, mid_mid, bot_left, bot_mid;
  wire [7:0] top_now = line_older[x_count];
  wire [7:0] mid_now = line_previous[x_count];
  wire signed [10:0] gx = -$signed({1'b0,top_left}) + $signed({1'b0,top_now}) - 2*$signed({1'b0,mid_left}) + 2*$signed({1'b0,mid_now}) - $signed({1'b0,bot_left}) + $signed({1'b0,pixel});
  wire signed [10:0] gy = -$signed({1'b0,top_left}) - 2*$signed({1'b0,top_mid}) - $signed({1'b0,top_now}) + $signed({1'b0,bot_left}) + 2*$signed({1'b0,bot_mid}) + $signed({1'b0,pixel});
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      x_count<=0; y_count<=0; edge_valid<=0; gradient_x<=0; gradient_y<=0;
      top_left<=0; top_mid<=0; mid_left<=0; mid_mid<=0; bot_left<=0; bot_mid<=0;
      for (i=0;i<IMAGE_WIDTH;i=i+1) begin line_previous[i]<=0; line_older[i]<=0; end
    end else begin
      edge_valid<=0;
      if (pixel_valid) begin
        line_older[x_count]<=line_previous[x_count]; line_previous[x_count]<=pixel;
        if (x_count>=2 && y_count>=2) begin
          gradient_x<=gx; gradient_y<=gy; edge_valid<=1;
        end
        if (x_count==IMAGE_WIDTH-1) begin x_count<=0; y_count<=y_count+1; top_left<=0; top_mid<=0; mid_left<=0; mid_mid<=0; bot_left<=0; bot_mid<=0; end
        else begin
          x_count<=x_count+1; top_left<=top_mid; top_mid<=top_now; mid_left<=mid_mid; mid_mid<=mid_now; bot_left<=bot_mid; bot_mid<=pixel;
        end
      end
    end
  end
endmodule
