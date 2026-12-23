export type LintSeverity = 'error' | 'warning';
export interface VerilogDiagnostic {
  readonly rule: string;
  readonly severity: LintSeverity;
  readonly line: number;
  readonly message: string;
}
export interface VerilogLintResult {
  readonly diagnostics: readonly VerilogDiagnostic[];
  readonly score: number;
  readonly errors: number;
  readonly warnings: number;
}
const lineAt = (source: string, index: number): number => source.slice(0, index).split('\n').length;
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (text) => text.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, (text) => ' '.repeat(text.length));
}
export function lintVerilog(source: string): VerilogLintResult {
  const clean = stripComments(source);
  const diagnostics: VerilogDiagnostic[] = [];
  const add = (rule: string, severity: LintSeverity, index: number, message: string): void => {
    diagnostics.push({ rule, severity, line: lineAt(clean, index), message });
  };
  const count = (pattern: RegExp): number => [...clean.matchAll(pattern)].length;
  const modules = count(/^\s*module\b/gm),
    ends = count(/^\s*endmodule\b/gm);
  if (modules !== ends || modules === 0)
    add('module-balance', 'error', 0, `module/endmodule mismatch (${modules}/${ends})`);
  const begins = count(/\bbegin\b/g),
    endTokens = count(/\bend\b/g);
  if (begins !== endTokens)
    add('begin-end-balance', 'error', 0, `begin/end mismatch (${begins}/${endTokens})`);
  const declared = new Set<string>();
  for (const match of clean.matchAll(
    /\b(?:input|output|inout|reg|wire|integer|parameter|localparam)\s+(?:(?:signed|unsigned)\s+)?(?:\[[^\]]+\]\s*)?([A-Za-z_]\w*)/g,
  ))
    declared.add(match[1]!);
  for (const match of clean.matchAll(
    /\b(?:input|output|inout|reg|wire)\s+(?:(?:signed|unsigned)\s+)?(?:\[[^\]]+\]\s*)?([A-Za-z_]\w*)/g,
  )) {
    const name = match[1]!;
    if (!declared.has(name))
      add('declaration-mismatch', 'error', match.index, `undeclared port/declaration ${name}`);
  }
  for (const match of clean.matchAll(
    /\b(output|input|inout)\s+(?:reg|wire\s+reg)\s+([A-Za-z_]\w*)/g,
  )) {
    if (!/\breg\b/.test(match[0]!) || match[1] !== 'output')
      add('port-kind', 'warning', match.index, `check net/variable kind for ${match[2]}`);
  }
  const alwaysBlocks = [
    ...clean.matchAll(
      /\balways\s*@\s*(\([^)]*\)|\*)\s*begin([\s\S]*?)\bend\s*(?=always|endmodule|$)/g,
    ),
  ];
  for (const block of alwaysBlocks) {
    const sequential = /posedge|negedge/i.test(block[1]!);
    const body = block[2]!;
    const assignmentBody = body
      .replace(/\b(?:integer|reg|wire)\b[^;]*;/g, '')
      .replace(/\b(?:if|while|for)\s*\([^)]*\)/g, '');
    if (sequential && /\b[A-Za-z_]\w*(?:\s*\[[^\]]+\])?\s*=(?!=)/.test(assignmentBody))
      add(
        'sequential-nonblocking',
        'error',
        block.index,
        `blocking assignment in sequential always block (expected <=)`,
      );
    if (!sequential && /<=/.test(body))
      add(
        'combinational-blocking',
        'error',
        block.index,
        `non-blocking assignment in combinational always block (expected =)`,
      );
    if (
      !sequential &&
      !/^[\s\S]*?\bif\s*\(/.test(
        body.slice(0, body.search(/\bif\s*\(/) < 0 ? body.length : body.search(/\bif\s*\(/)),
      )
    ) {
      for (const conditional of body.matchAll(/\bif\s*\([^)]*\)\s*([^;]+;)/g)) {
        const tail = body.slice((conditional.index ?? 0) + conditional[0].length);
        if (!/^\s*else\b/.test(tail))
          add(
            'latch-risk',
            'warning',
            block.index + (conditional.index ?? 0),
            'conditional combinational assignment may infer a latch',
          );
      }
    }
    for (const c of body.matchAll(/\bcase\s*\([^)]*\)([\s\S]*?)\bendcase\b/g))
      if (!/\bdefault\s*:/.test(c[1]!))
        add(
          'case-default',
          'warning',
          block.index + c.index,
          'case statement has no default branch',
        );
  }
  if (
    /\b(?:rst_n|reset_n|ARESETN|wr_rst_n|rd_rst_n)\b/.test(clean) &&
    /negedge\s+(?:rst_n|reset_n|ARESETN|wr_rst_n|rd_rst_n)/.test(clean) &&
    /if\s*\(\s*(?:rst_n|reset_n|ARESETN|wr_rst_n|rd_rst_n)\s*\)/.test(clean)
  )
    add(
      'reset-polarity',
      'error',
      clean.search(/if\s*\(\s*(?:rst_n|reset_n|ARESETN|wr_rst_n|rd_rst_n)\s*\)/),
      'active-low reset is tested as active-high',
    );
  diagnostics.sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
  const errors = diagnostics.filter((d) => d.severity === 'error').length,
    warnings = diagnostics.length - errors;
  return { diagnostics, errors, warnings, score: Math.max(0, 100 - errors * 20 - warnings * 5) };
}
