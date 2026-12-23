# TinySilicon-RTL

A compact hardware IP library with eight synthesizable Verilog-2001 cores, TypeScript golden models, self-checking HDL benches, and an interactive catalog with live source lint scores.

## Quick start

```sh
npm install
npm run dev
```

Run `npm run typecheck`, `npm test`, and `npm run build` to verify the project.

## IP overview

```mermaid
flowchart LR
  AXI[AXI4-Lite Register File] --> BUS[Bus / Control]
  FIFO[Async Gray FIFO] --> CDC[Clock Domain Crossing]
  RR[Round-Robin Arbiter] --> BUS
  UART[UART TX/RX] --> SER[Serial I/O]
  SPI[SPI Master] --> SER
  RV[RV32I 5-stage Core] --> CPU[Processor]
  MAC[Booth-4 Wallace MAC] --> DSP[DSP]
  SOBEL[Sobel Conv2D] --> VISION[Vision]
  RTL[Verilog-2001 RTL] --> LINT[Static source linter]
  RTL --> TB[Self-checking Verilog benches]
  GOLD[TypeScript golden models] --> TEST[Vitest cycle/reference suite]
  LINT --> TEST
```

## Verification matrix

| Core | RTL bench | Golden model coverage |
|---|---:|---|
| AXI4-Lite register file | Yes | Independent address/data handshakes, strobes, reads, bounds |
| Async Gray FIFO | Yes | Synchronizer latency, full/empty, ordered data, pointer wrap |
| Round-robin arbiter | Yes | One-hot grants, persistent contention, fair rotation |
| UART TX/RX | Yes | 8-N-1 framing and all byte values |
| SPI master | Yes | CPOL/CPHA modes, edge traces, sampled data |
| RV32I 5-stage core | Yes | Arithmetic, branches, forwarding dependencies, memory |
| Booth-4 Wallace MAC | Yes | Signed extrema, accumulator wrap, width boundaries |
| Sobel Conv2D | Yes | Gradients, image borders, degenerate and ragged inputs |
| Verilog linter | — | Structure, assignment style, case defaults, reset polarity, latch risk |

The catalog computes lint diagnostics and a score directly from each core's RTL source. RTL is in `rtl/`, benches in `tb/`, golden models in `src/golden/`, and the pure linter in `src/lint/verilogLint.ts`.

## Design notes

Golden models are deterministic and DOM-free. The linter is a lightweight static checker for the project’s Verilog-2001 coding patterns; it is not a replacement for elaboration, synthesis, or formal verification. See [ARCHITECTURE.md](ARCHITECTURE.md).
