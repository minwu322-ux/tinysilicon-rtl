# TinySilicon RTL

![CI](https://github.com/minwu322-ux/tinysilicon-rtl/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

![Preview](docs/preview.png)

Synthesizable Verilog-2001 RTL IP core collection paired with TypeScript golden reference models, a built-in static linter, an interactive explorer UI, and **real Icarus Verilog (`iverilog -g2001 -Wall` + `vvp`) simulation verified on every GitHub Actions CI run**.

## RTL Cores (8 Modules)

| Core | Description | Testbench |
|---|---|---|
| `rv32i_5stage.v` | 5-stage RV32I pipeline: full ALU (`ADD/SUB/AND/OR/XOR/SLL/SRL/SRA/SLT/SLTU`), `LUI`/`AUIPC`, `JAL`/`JALR`, EX/MEM & MEM/WB forwarding, load-use stall unit, branch comparator & flush | `tb_rv32i_5stage.v` |
| `axi_lite_regfile.v` | AXI4-Lite slave register file with independent AW/W acceptance, byte strobes (`WSTRB`), and `SLVERR` (`2'b10`) on out-of-range reads/writes | `tb_axi_lite_regfile.v` |
| `async_gray_fifo.v` | Dual-clock asynchronous FIFO using Gray-coded pointers and 2-FF CDC synchronizers | `tb_async_gray_fifo.v` |
| `booth4_wallace_mac.v` | Signed Radix-4 Booth multiply-accumulate unit | `tb_booth4_wallace_mac.v` |
| `round_robin_arbiter.v` | Fair parameterized round-robin arbiter | `tb_round_robin_arbiter.v` |
| `sobel_conv2d.v` | Streaming 3脳3 Sobel edge-detection convolution engine | `tb_sobel_conv2d.v` |
| `spi_master.v` | Configurable SPI master supporting CPOL/CPHA modes | `tb_spi_master.v` |
| `uart_8n1.v` | 8N1 UART transceiver with 2-FF RX metastability synchronizer and framing error detection | `tb_uart_8n1.v` |

## Verification

- **GitHub Actions CI** runs:
  1. `npm run typecheck` (`tsc --noEmit`)
  2. `npm test` (113 Vitest tests: golden reference models, static Verilog-2001 lint scoring 0 errors / 0 warnings across all 8 cores, structural checks)
  3. `npm run build`
  4. `iverilog -g2001 -Wall` compilation and `vvp` execution of **all 8 RTL cores & self-checking testbenches** asserting `PASS`

## Quickstart

```bash
npm install
npm run dev       # Launch interactive RTL explorer UI
npm test          # Vitest suite (113 tests)
npm run build     # Production build
```

## Scope & Honest Boundaries

- `rv32i_5stage.v` implements the core integer subset without CSRs, interrupts, or compressed (`C`) extensions.
