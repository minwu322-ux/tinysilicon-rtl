`timescale 1ns/1ps
module rv32i_5stage (
  input wire clk, input wire rst_n,
  output reg [31:0] imem_addr, input wire [31:0] imem_data,
  output reg dmem_we, output reg [31:0] dmem_addr, output reg [31:0] dmem_wdata, input wire [31:0] dmem_rdata
);
  reg [31:0] pc, ifid_pc, ifid_inst;
  reg [31:0] idex_pc, idex_a, idex_b, idex_imm;
  reg [4:0] idex_rs1, idex_rs2, idex_rd;
  reg [6:0] idex_opcode; reg [2:0] idex_funct3; reg [6:0] idex_funct7;
  reg idex_regwrite, idex_memread, idex_memwrite, idex_memtoreg, idex_branch, idex_aluimm;
  reg [31:0] exmem_alu, exmem_b; reg [4:0] exmem_rd; reg exmem_regwrite, exmem_memread, exmem_memwrite, exmem_memtoreg;
  reg [31:0] memwb_value; reg [4:0] memwb_rd; reg memwb_regwrite;
  reg [31:0] regs [0:31];
  integer i;
  wire [6:0] opcode = ifid_inst[6:0];
  wire [4:0] rs1 = ifid_inst[19:15];
  wire [4:0] rs2 = ifid_inst[24:20];
  wire [4:0] rd = ifid_inst[11:7];
  wire [2:0] funct3 = ifid_inst[14:12];
  wire [6:0] funct7 = ifid_inst[31:25];
  reg [31:0] immediate;
  reg dec_regwrite, dec_memread, dec_memwrite, dec_memtoreg, dec_branch, dec_aluimm;
  always @* begin
    immediate = 0; dec_regwrite=0; dec_memread=0; dec_memwrite=0; dec_memtoreg=0; dec_branch=0; dec_aluimm=0;
    case (opcode)
      7'b0010011: begin immediate={{20{ifid_inst[31]}},ifid_inst[31:20]}; dec_regwrite=1; dec_aluimm=1; end
      7'b0110011: dec_regwrite=1;
      7'b0000011: begin immediate={{20{ifid_inst[31]}},ifid_inst[31:20]}; dec_regwrite=1; dec_memread=1; dec_memtoreg=1; dec_aluimm=1; end
      7'b0100011: begin immediate={{20{ifid_inst[31]}},ifid_inst[31:25],ifid_inst[11:7]}; dec_memwrite=1; dec_aluimm=1; end
      7'b1100011: begin immediate={{19{ifid_inst[31]}},ifid_inst[31],ifid_inst[7],ifid_inst[30:25],ifid_inst[11:8],1'b0}; dec_branch=1; end
      default: begin end
    endcase
  end
  reg [31:0] alu_result;
  always @* begin
    if (idex_branch) alu_result = idex_a - idex_b;
    else if (idex_opcode==7'b0110011 && idex_funct3==0 && idex_funct7==7'b0100000) alu_result=idex_a-idex_b;
    else alu_result = idex_a + (idex_aluimm ? idex_imm : idex_b);
  end
  always @* begin
    imem_addr = pc; dmem_addr=exmem_alu; dmem_wdata=exmem_b; dmem_we=exmem_memwrite;
  end
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      pc<=0; ifid_pc<=0; ifid_inst<=0; idex_pc<=0; idex_a<=0; idex_b<=0; idex_imm<=0;
      idex_rs1<=0; idex_rs2<=0; idex_rd<=0; idex_opcode<=0; idex_funct3<=0; idex_funct7<=0;
      idex_regwrite<=0; idex_memread<=0; idex_memwrite<=0; idex_memtoreg<=0; idex_branch<=0; idex_aluimm<=0;
      exmem_alu<=0; exmem_b<=0; exmem_rd<=0; exmem_regwrite<=0; exmem_memread<=0; exmem_memwrite<=0; exmem_memtoreg<=0;
      memwb_value<=0; memwb_rd<=0; memwb_regwrite<=0;
      for (i=0;i<32;i=i+1) regs[i]<=0;
    end else begin
      if (memwb_regwrite && memwb_rd!=0) regs[memwb_rd]<=memwb_value;
      regs[0]<=0;
      if (idex_branch && alu_result==0) pc<=idex_pc+idex_imm; else pc<=pc+4;
      ifid_pc<=pc; ifid_inst<=imem_data;
      idex_pc<=ifid_pc; idex_a<=regs[rs1]; idex_b<=regs[rs2]; idex_imm<=immediate;
      idex_rs1<=rs1; idex_rs2<=rs2; idex_rd<=rd; idex_opcode<=opcode; idex_funct3<=funct3; idex_funct7<=funct7;
      idex_regwrite<=dec_regwrite; idex_memread<=dec_memread; idex_memwrite<=dec_memwrite; idex_memtoreg<=dec_memtoreg; idex_branch<=dec_branch; idex_aluimm<=dec_aluimm;
      exmem_alu<=alu_result; exmem_b<=idex_b; exmem_rd<=idex_rd; exmem_regwrite<=idex_regwrite;
      exmem_memread<=idex_memread; exmem_memwrite<=idex_memwrite; exmem_memtoreg<=idex_memtoreg;
      memwb_value<=exmem_memtoreg ? dmem_rdata : exmem_alu; memwb_rd<=exmem_rd; memwb_regwrite<=exmem_regwrite;
    end
  end
endmodule
