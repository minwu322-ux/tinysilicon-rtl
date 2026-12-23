# Architecture

```text
rtl/*.v ──> synthesis / tb/*.v
   │
   └── behavioral contract ──> src/golden/*.ts ──> Vitest
                                      │
                                src/web portal
```

`src/core` and `src/golden` contain deterministic, DOM-free models. The web layer only renders catalog data and parameter previews. RTL has no dependency on the application and is intended to be compiled by a Verilog-2001 tool.

## Invariants

* Every sequential RTL block has an explicit active-low asynchronous reset and no inferred latches.
* Gray FIFO pointers change one bit per increment; full and empty are pointer comparisons in the respective clock domains.
* Arbiter grants at most one request and advances its cursor after a successful grant.
* UART uses one start bit, eight data bits LSB-first, and one stop bit.
* The software models use deterministic clock steps and mask arithmetic at the declared width.
* Sobel edges are zero-padded, matching the reference implementation.

The UI uses CSS custom properties for both themes, and SVG diagrams use viewBox coordinates so they remain crisp at any size.
