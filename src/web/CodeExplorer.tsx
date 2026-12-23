import { type ReactElement, useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import type { IpCore } from '../catalog';

interface CodeExplorerProps {
  readonly core: IpCore;
}
type SourceTab = 'rtl' | 'tb';

export function CodeExplorer({ core }: CodeExplorerProps): ReactElement {
  const [tab, setTab] = useState<SourceTab>('rtl');
  const [copied, setCopied] = useState(false);
  const source = tab === 'rtl' ? core.rtl : core.testbench;
  const fileName = tab === 'rtl' ? `${core.id}.v` : `tb_${core.id}.v`;
  const copySource = async (): Promise<void> => {
    await navigator.clipboard.writeText(source);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };
  return (
    <section
      className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm"
      aria-label="RTL code explorer"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <FileCode2 size={17} className="text-[var(--accent)]" /> Live RTL / TB Explorer
        </div>
        <div className="flex items-center gap-2">
          <div
            className="flex rounded-lg bg-[var(--surface-2)] p-1"
            role="tablist"
            aria-label="source file"
          >
            <button
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${tab === 'rtl' ? 'bg-[var(--surface)] text-[var(--accent)] shadow-sm' : 'text-[var(--muted)]'}`}
              onClick={() => setTab('rtl')}
              role="tab"
              aria-selected={tab === 'rtl'}
            >
              RTL
            </button>
            <button
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${tab === 'tb' ? 'bg-[var(--surface)] text-[var(--accent)] shadow-sm' : 'text-[var(--muted)]'}`}
              onClick={() => setTab('tb')}
              role="tab"
              aria-selected={tab === 'tb'}
            >
              Testbench
            </button>
          </div>
          <button
            className="rounded-lg border border-[var(--border)] p-2 text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            onClick={() => void copySource()}
            title="Copy source"
            aria-label="Copy source"
          >
            {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
          </button>
        </div>
      </div>
      <div className="flex items-center gap-2 border-b border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-xs text-[var(--muted)]">
        <span className="h-2 w-2 rounded-full bg-emerald-400" />{' '}
        <span className="mono">{fileName}</span>
        <span className="ml-auto">{source.split('\n').length} lines</span>
      </div>
      <pre className="max-h-[440px] overflow-auto bg-[#0c1524] p-4 text-[11px] leading-5 text-slate-300">
        <code>
          {source.split('\n').map((line, index) => (
            <span className="block" key={`${fileName}-${index}`}>
              <span className="mr-4 inline-block w-8 select-none text-right text-slate-600">
                {index + 1}
              </span>
              {line || ' '}
            </span>
          ))}
        </code>
      </pre>
    </section>
  );
}
