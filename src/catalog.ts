import axiRtl from '../rtl/axi_lite_regfile.v?raw';
import axiTb from '../tb/tb_axi_lite_regfile.v?raw';
import fifoRtl from '../rtl/async_gray_fifo.v?raw';
import fifoTb from '../tb/tb_async_gray_fifo.v?raw';
import arbiterRtl from '../rtl/round_robin_arbiter.v?raw';
import arbiterTb from '../tb/tb_round_robin_arbiter.v?raw';
import uartRtl from '../rtl/uart_8n1.v?raw';
import uartTb from '../tb/tb_uart_8n1.v?raw';
import spiRtl from '../rtl/spi_master.v?raw';
import spiTb from '../tb/tb_spi_master.v?raw';
import rvRtl from '../rtl/rv32i_5stage.v?raw';
import rvTb from '../tb/tb_rv32i_5stage.v?raw';
import macRtl from '../rtl/booth4_wallace_mac.v?raw';
import macTb from '../tb/tb_booth4_wallace_mac.v?raw';
import sobelRtl from '../rtl/sobel_conv2d.v?raw';
import sobelTb from '../tb/tb_sobel_conv2d.v?raw';

export interface ParameterSpec {
  readonly name: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly initial: number;
}
export interface IpCore {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly description: string;
  readonly parameters: readonly ParameterSpec[];
  readonly ports: readonly string[];
  readonly rtl: string;
  readonly testbench: string;
}
export const cores: readonly IpCore[] = [
  {
    id: 'axi',
    title: 'AXI4-Lite Register File',
    category: 'Bus interface',
    description:
      'Single-outstanding, independently buffered AXI4-Lite read/write register bank with byte strobes.',
    parameters: [
      { name: 'DATA_WIDTH', label: 'Data width', min: 8, max: 32, initial: 32 },
      { name: 'NUM_REGS', label: 'Registers', min: 1, max: 32, initial: 8 },
    ],
    ports: ['AW / W / B channels', 'AR / R channels'],
    rtl: axiRtl,
    testbench: axiTb,
  },
  {
    id: 'fifo',
    title: 'Async Gray FIFO',
    category: 'Clock crossing',
    description: 'Dual-clock FIFO with Gray-coded pointers and two-stage pointer synchronizers.',
    parameters: [
      { name: 'DATA_WIDTH', label: 'Data width', min: 1, max: 32, initial: 8 },
      { name: 'ADDR_WIDTH', label: 'Address width', min: 2, max: 10, initial: 3 },
    ],
    ports: ['wr_clk / wr_en / full', 'rd_clk / rd_en / empty'],
    rtl: fifoRtl,
    testbench: fifoTb,
  },
  {
    id: 'arbiter',
    title: 'Round-Robin Arbiter',
    category: 'Interconnect',
    description:
      'Rotating-priority one-hot request selector with advance-on-accepted-grant behavior.',
    parameters: [{ name: 'N', label: 'Requesters', min: 1, max: 16, initial: 4 }],
    ports: ['request[N-1:0]', 'grant[N-1:0]'],
    rtl: arbiterRtl,
    testbench: arbiterTb,
  },
  {
    id: 'uart',
    title: 'UART TX / RX',
    category: 'Serial',
    description: 'Full-duplex 8-N-1 UART with configurable clocks per bit.',
    parameters: [{ name: 'CLKS_PER_BIT', label: 'Clocks / bit', min: 4, max: 4096, initial: 16 }],
    ports: ['tx_start / tx_data / tx', 'rx / rx_data / rx_valid'],
    rtl: uartRtl,
    testbench: uartTb,
  },
  {
    id: 'spi',
    title: 'SPI Master',
    category: 'Serial',
    description: 'Parameterized synchronous master with CPOL/CPHA mode selection.',
    parameters: [
      { name: 'DATA_WIDTH', label: 'Data width', min: 2, max: 32, initial: 8 },
      { name: 'CLK_DIV', label: 'Divider', min: 1, max: 256, initial: 2 },
    ],
    ports: ['start / tx_data / miso', 'mosi / sclk / done'],
    rtl: spiRtl,
    testbench: spiTb,
  },
  {
    id: 'rv32',
    title: '5-stage RV32I Core',
    category: 'Processor',
    description:
      'Compact IF/ID/EX/MEM/WB pipeline for arithmetic, load/store, and conditional branch instructions.',
    parameters: [{ name: 'RESET_PC', label: 'Reset PC', min: 0, max: 4096, initial: 0 }],
    ports: ['imem_addr / imem_data', 'dmem_we / dmem_addr / dmem_rdata'],
    rtl: rvRtl,
    testbench: rvTb,
  },
  {
    id: 'mac',
    title: 'Booth-4 Wallace MAC',
    category: 'DSP',
    description: 'Signed radix-4 Booth recoding and clocked multiply-accumulate datapath.',
    parameters: [{ name: 'WIDTH', label: 'Operand width', min: 2, max: 16, initial: 16 }],
    ports: ['operand_a / operand_b', 'enable / accumulator'],
    rtl: macRtl,
    testbench: macTb,
  },
  {
    id: 'sobel',
    title: '2D Sobel Conv2D',
    category: 'Vision',
    description: 'Streaming 3×3 Sobel gradient engine backed by two line buffers.',
    parameters: [{ name: 'IMAGE_WIDTH', label: 'Image width', min: 3, max: 512, initial: 16 }],
    ports: ['pixel_valid / pixel', 'edge_valid / gradient_x / gradient_y'],
    rtl: sobelRtl,
    testbench: sobelTb,
  },
];
