module tb_sobel_conv2d;
  reg clk=0,rst_n=0,valid=0; reg [7:0] pixel=0; wire ev; wire signed [10:0] gx,gy; always #5 clk=~clk;
  sobel_conv2d #(.IMAGE_WIDTH(4)) dut(clk,rst_n,valid,pixel,ev,gx,gy);
  integer i;
  initial begin #12 rst_n=1; for(i=0;i<16;i=i+1) begin @(negedge clk); valid=1; pixel=(i%4)*20; end @(negedge clk); valid=0; if(!ev && gx==0 && gy==0) $fatal(1,"Sobel has no gradients"); $display("PASS"); $finish; end
endmodule
