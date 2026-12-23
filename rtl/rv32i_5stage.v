`timescale 1ns/1ps
module rv32i_5stage (
  input wire clk,
  input wire rst_n,
  output reg [31:0] imem_addr,
  input wire [31:0] imem_data,
  output reg dmem_we,
  output reg [31:0] dmem_addr,
  output reg [31:0] dmem_wdata,
  input wire [31:0] dmem_rdata
);
  reg [31:0] pc, ifid_pc, ifid_inst;
  reg [31:0] idex_pc, idex_a, idex_b, idex_imm;
  reg [4:0] idex_rs1, idex_rs2, idex_rd;
  reg [6:0] idex_opcode;
  reg [2:0] idex_funct3;
  reg [6:0] idex_funct7;
  reg idex_regwrite, idex_memread, idex_memwrite, idex_memtoreg;
  reg idex_branch, idex_aluimm, idex_lui, idex_auipc, idex_jal, idex_jalr;
  reg [31:0] exmem_alu, exmem_b;
  reg [4:0] exmem_rd;
  reg exmem_regwrite, exmem_memread, exmem_memwrite, exmem_memtoreg;
  reg [31:0] memwb_value;
  reg [4:0] memwb_rd;
  reg memwb_regwrite;
  reg [31:0] regs [0:31];
  integer i;

  wire [6:0] opcode = ifid_inst[6:0];
  wire [4:0] rs1 = ifid_inst[19:15];
  wire [4:0] rs2 = ifid_inst[24:20];
  wire [4:0] rd = ifid_inst[11:7];
  wire [2:0] funct3 = ifid_inst[14:12];
  wire [6:0] funct7 = ifid_inst[31:25];

  reg [31:0] immediate;
  reg dec_regwrite, dec_memread, dec_memwrite, dec_memtoreg;
  reg dec_branch, dec_aluimm, dec_lui, dec_auipc, dec_jal, dec_jalr;

  always @* begin
    immediate = 32'd0;
    dec_regwrite = 1'b0;
    dec_memread = 1'b0;
    dec_memwrite = 1'b0;
    dec_memtoreg = 1'b0;
    dec_branch = 1'b0;
    dec_aluimm = 1'b0;
    dec_lui = 1'b0;
    dec_auipc = 1'b0;
    dec_jal = 1'b0;
    dec_jalr = 1'b0;
    case (opcode)
      7'b0010011: begin
        immediate = {{20{ifid_inst[31]}}, ifid_inst[31:20]};
        dec_regwrite = 1'b1;
        dec_aluimm = 1'b1;
      end
      7'b0110011: begin
        dec_regwrite = 1'b1;
      end
      7'b0000011: begin
        immediate = {{20{ifid_inst[31]}}, ifid_inst[31:20]};
        dec_regwrite = 1'b1;
        dec_memread = 1'b1;
        dec_memtoreg = 1'b1;
        dec_aluimm = 1'b1;
      end
      7'b0100011: begin
        immediate = {{20{ifid_inst[31]}}, ifid_inst[31:25], ifid_inst[11:7]};
        dec_memwrite = 1'b1;
        dec_aluimm = 1'b1;
      end
      7'b1100011: begin
        immediate = {{19{ifid_inst[31]}}, ifid_inst[31], ifid_inst[7], ifid_inst[30:25], ifid_inst[11:8], 1'b0};
        dec_branch = 1'b1;
      end
      7'b0110111: begin
        immediate = {ifid_inst[31:12], 12'd0};
        dec_regwrite = 1'b1;
        dec_lui = 1'b1;
      end
      7'b0010111: begin
        immediate = {ifid_inst[31:12], 12'd0};
        dec_regwrite = 1'b1;
        dec_auipc = 1'b1;
      end
      7'b1101111: begin
        immediate = {{11{ifid_inst[31]}}, ifid_inst[31], ifid_inst[19:12], ifid_inst[20], ifid_inst[30:21], 1'b0};
        dec_regwrite = 1'b1;
        dec_jal = 1'b1;
      end
      7'b1100111: begin
        immediate = {{20{ifid_inst[31]}}, ifid_inst[31:20]};
        dec_regwrite = 1'b1;
        dec_aluimm = 1'b1;
        dec_jalr = 1'b1;
      end
      default: begin
      end
    endcase
  end

  // Load-use hazard detection unit
  wire stall_if_id = idex_memread && (idex_rd != 5'd0) &&
                     ((idex_rd == rs1) || (idex_rd == rs2));

  // EX/MEM and MEM/WB data forwarding unit
  wire [1:0] fwd_a =
    (exmem_regwrite && (exmem_rd != 5'd0) && (exmem_rd == idex_rs1)) ? 2'b10 :
    (memwb_regwrite && (memwb_rd != 5'd0) && (memwb_rd == idex_rs1)) ? 2'b01 : 2'b00;
  wire [1:0] fwd_b =
    (exmem_regwrite && (exmem_rd != 5'd0) && (exmem_rd == idex_rs2)) ? 2'b10 :
    (memwb_regwrite && (memwb_rd != 5'd0) && (memwb_rd == idex_rs2)) ? 2'b01 : 2'b00;

  wire [31:0] op_a = (fwd_a == 2'b10) ? exmem_alu :
                     (fwd_a == 2'b01) ? memwb_value : idex_a;
  wire [31:0] rs2_fwd = (fwd_b == 2'b10) ? exmem_alu :
                        (fwd_b == 2'b01) ? memwb_value : idex_b;
  wire [31:0] op_b = idex_aluimm ? idex_imm : rs2_fwd;
  wire [4:0] shamt = op_b[4:0];
  wire is_sub = (!idex_aluimm && idex_funct7 == 7'b0100000);
  wire is_sra = (idex_funct7 == 7'b0100000);

  reg [31:0] alu_core;
  always @* begin
    alu_core = 32'd0;
    case (idex_funct3)
      3'b000: alu_core = is_sub ? (op_a - op_b) : (op_a + op_b);
      3'b001: alu_core = op_a << shamt;
      3'b010: alu_core = ($signed(op_a) < $signed(op_b)) ? 32'd1 : 32'd0;
      3'b011: alu_core = (op_a < op_b) ? 32'd1 : 32'd0;
      3'b100: alu_core = op_a ^ op_b;
      3'b101: alu_core = is_sra ? ($signed(op_a) >>> shamt) : (op_a >> shamt);
      3'b110: alu_core = op_a | op_b;
      3'b111: alu_core = op_a & op_b;
      default: alu_core = 32'd0;
    endcase
  end
  wire [31:0] alu_result =
    (idex_jal || idex_jalr) ? (idex_pc + 32'd4) :
    idex_lui ? idex_imm :
    idex_auipc ? (idex_pc + idex_imm) :
    (idex_memread || idex_memwrite) ? (op_a + idex_imm) : alu_core;

  // Branch comparator & flush control
  reg branch_cond;
  always @* begin
    branch_cond = 1'b0;
    case (idex_funct3)
      3'b000: branch_cond = (op_a == rs2_fwd);
      3'b001: branch_cond = (op_a != rs2_fwd);
      3'b100: branch_cond = ($signed(op_a) < $signed(rs2_fwd));
      3'b101: branch_cond = ($signed(op_a) >= $signed(rs2_fwd));
      3'b110: branch_cond = (op_a < rs2_fwd);
      3'b111: branch_cond = (op_a >= rs2_fwd);
      default: branch_cond = 1'b0;
    endcase
  end
  wire branch_taken = idex_branch && branch_cond;
  wire jump_taken = idex_jal || idex_jalr;
  wire [31:0] redirect_pc = idex_jalr ? ((op_a + idex_imm) & ~32'd1) : (idex_pc + idex_imm);
  wire flush_if_id = branch_taken || jump_taken;

  always @* begin
    imem_addr = pc;
    dmem_addr = exmem_alu;
    dmem_wdata = exmem_b;
    dmem_we = exmem_memwrite;
  end

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      pc <= 32'd0; ifid_pc <= 32'd0; ifid_inst <= 32'd0;
      idex_pc <= 32'd0; idex_a <= 32'd0; idex_b <= 32'd0; idex_imm <= 32'd0;
      idex_rs1 <= 5'd0; idex_rs2 <= 5'd0; idex_rd <= 5'd0;
      idex_opcode <= 7'd0; idex_funct3 <= 3'd0; idex_funct7 <= 7'd0;
      idex_regwrite <= 1'b0; idex_memread <= 1'b0; idex_memwrite <= 1'b0;
      idex_memtoreg <= 1'b0; idex_branch <= 1'b0; idex_aluimm <= 1'b0;
      idex_lui <= 1'b0; idex_auipc <= 1'b0; idex_jal <= 1'b0; idex_jalr <= 1'b0;
      exmem_alu <= 32'd0; exmem_b <= 32'd0; exmem_rd <= 5'd0;
      exmem_regwrite <= 1'b0; exmem_memread <= 1'b0; exmem_memwrite <= 1'b0; exmem_memtoreg <= 1'b0;
      memwb_value <= 32'd0; memwb_rd <= 5'd0; memwb_regwrite <= 1'b0;
      for (i = 0; i < 32; i = i + 1) regs[i] <= 32'd0;
    end else begin
      if (memwb_regwrite && (memwb_rd != 5'd0)) regs[memwb_rd] <= memwb_value;
      regs[0] <= 32'd0;

      if (flush_if_id) begin
        pc <= redirect_pc;
        ifid_pc <= 32'd0;
        ifid_inst <= 32'h0000_0013;
      end else if (!stall_if_id) begin
        pc <= pc + 32'd4;
        ifid_pc <= pc;
        ifid_inst <= imem_data;
      end

      if (flush_if_id || stall_if_id) begin
        idex_pc <= 32'd0; idex_a <= 32'd0; idex_b <= 32'd0; idex_imm <= 32'd0;
        idex_rs1 <= 5'd0; idex_rs2 <= 5'd0; idex_rd <= 5'd0;
        idex_opcode <= 7'd0; idex_funct3 <= 3'd0; idex_funct7 <= 7'd0;
        idex_regwrite <= 1'b0; idex_memread <= 1'b0; idex_memwrite <= 1'b0;
        idex_memtoreg <= 1'b0; idex_branch <= 1'b0; idex_aluimm <= 1'b0;
        idex_lui <= 1'b0; idex_auipc <= 1'b0; idex_jal <= 1'b0; idex_jalr <= 1'b0;
      end else begin
        idex_pc <= ifid_pc; idex_a <= regs[rs1]; idex_b <= regs[rs2]; idex_imm <= immediate;
        idex_rs1 <= rs1; idex_rs2 <= rs2; idex_rd <= rd;
        idex_opcode <= opcode; idex_funct3 <= funct3; idex_funct7 <= funct7;
        idex_regwrite <= dec_regwrite; idex_memread <= dec_memread; idex_memwrite <= dec_memwrite;
        idex_memtoreg <= dec_memtoreg; idex_branch <= dec_branch; idex_aluimm <= dec_aluimm;
        idex_lui <= dec_lui; idex_auipc <= dec_auipc; idex_jal <= dec_jal; idex_jalr <= dec_jalr;
      end

      exmem_alu <= alu_result;
      exmem_b <= rs2_fwd;
      exmem_rd <= idex_rd;
      exmem_regwrite <= idex_regwrite;
      exmem_memread <= idex_memread;
      exmem_memwrite <= idex_memwrite;
      exmem_memtoreg <= idex_memtoreg;

      memwb_value <= exmem_memtoreg ? dmem_rdata : exmem_alu;
      memwb_rd <= exmem_rd;
      memwb_regwrite <= exmem_regwrite;
    end
  end
endmodule
