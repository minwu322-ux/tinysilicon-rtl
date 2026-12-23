import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const rtlDirectory = join(process.cwd(), 'rtl');
const rtlFiles = readdirSync(rtlDirectory).filter((file) => file.endsWith('.v'));
describe('Verilog structural and width lint', () => {
  it('contains all eight independent RTL modules with balanced declarations', () => {
    expect(rtlFiles).toHaveLength(8);
    for (const file of rtlFiles) {
      const source = readFileSync(join(rtlDirectory, file), 'utf8');
      const modules = source.match(/^\s*module\s+[A-Za-z_]\w*/gm) ?? [];
      const endings = source.match(/^\s*endmodule\b/gm) ?? [];
      expect(modules, file).toHaveLength(1);
      expect(endings, file).toHaveLength(1);
      expect(source, file).not.toMatch(/\bTODO\b|\bplaceholder\b/i);
      expect(source, file).not.toMatch(/\b(?:input|output|inout)\s+(?:reg|wire)?\s*,/);
    }
  });
  it('provides self-checking benches for all named cores', () => {
    const tbDirectory = join(process.cwd(), 'tb');
    const benches = readdirSync(tbDirectory).filter((file) => file.endsWith('.v'));
    expect(benches).toHaveLength(8);
    for (const bench of benches)
      expect(readFileSync(join(tbDirectory, bench), 'utf8')).toMatch(/\$fatal/);
  });
});
