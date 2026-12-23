import { type ReactElement, useEffect, useMemo, useState } from 'react';
import { Cpu, ExternalLink, Moon, Search, Sun, Terminal, Zap } from 'lucide-react';
import { cores } from './catalog';
import { CodeExplorer } from './web/CodeExplorer';
import { Parameterizer } from './web/Parameterizer';
import { SignalDiagram } from './web/SignalDiagram';
import { lintVerilog } from './lint/verilogLint';

const categories = ['All', ...Array.from(new Set(cores.map((core) => core.category)))];
const lintResults = new Map(cores.map((core) => [core.id, lintVerilog(core.rtl)]));

export function App(): ReactElement {
  const [selectedId, setSelectedId] = useState(cores[0]!.id);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [dark, setDark] = useState(false);
  const selected = cores.find((core) => core.id === selectedId) ?? cores[0]!;
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return cores.filter(
      (core) =>
        (category === 'All' || core.category === category) &&
        (!normalized ||
          `${core.title} ${core.description} ${core.category}`.toLowerCase().includes(normalized)),
    );
  }, [category, query]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);
  useEffect(() => {
    if (!filtered.some((core) => core.id === selectedId) && filtered[0])
      setSelectedId(filtered[0].id);
  }, [filtered, selectedId]);
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500 text-white shadow-lg shadow-cyan-500/20">
              <Cpu size={21} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black tracking-tight">
                  TinySilicon<span className="text-cyan-500">-RTL</span>
                </h1>
                <span className="hidden rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-emerald-500 sm:inline">
                  verified library
                </span>
              </div>
              <p className="text-[11px] text-[var(--muted)]">
                Parameterized hardware IP · golden references · open RTL
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)] sm:flex"
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
            >
              Docs <ExternalLink size={13} />
            </a>
            <button
              className="grid h-9 w-9 place-items-center rounded-lg border border-[var(--border)] text-[var(--muted)] transition hover:border-cyan-400 hover:text-cyan-500"
              onClick={() => setDark((value) => !value)}
              aria-label="Toggle color theme"
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8">
        <section className="relative mb-7 overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/10 via-[var(--surface)] to-[var(--surface)] p-6 sm:p-9">
          <div className="pointer-events-none absolute -right-14 -top-20 h-72 w-72 rounded-full border border-cyan-400/20" />
          <div className="pointer-events-none absolute -right-2 -top-8 h-52 w-52 rounded-full border border-cyan-400/10" />
          <div className="relative max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-cyan-500">
              <Zap size={13} /> Silicon in miniature
            </div>
            <h2 className="max-w-2xl text-3xl font-black tracking-tight sm:text-5xl">
              From parameters to <span className="text-cyan-500">provable RTL.</span>
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--muted)]">
              Explore synthesizable Verilog-2001 IP, tune its geometry, inspect signal flow, and
              compare every block against a deterministic TypeScript golden reference.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 text-xs">
              <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-semibold">
                <b className="mono text-cyan-500">08</b> core families
              </span>
              <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-semibold">
                <b className="mono text-emerald-500">100%</b> DOM-free models
              </span>
              <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-semibold">
                <b className="mono text-amber-500">SV-2001</b> compatible RTL
              </span>
            </div>
          </div>
        </section>
        <div className="grid gap-6 lg:grid-cols-[330px_minmax(0,1fr)]">
          <aside className="h-fit rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm lg:sticky lg:top-24">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold">IP catalog</h2>
              <span className="mono rounded-md bg-[var(--surface-2)] px-2 py-1 text-[10px] text-[var(--muted)]">
                {filtered.length}/{cores.length}
              </span>
            </div>
            <label className="relative block">
              <Search className="absolute left-3 top-2.5 text-[var(--muted)]" size={15} />
              <input
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] py-2 pl-9 pr-3 text-xs outline-none transition focus:border-cyan-400"
                placeholder="Search cores..."
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
              />
            </label>
            <div className="my-4 flex gap-1 overflow-auto pb-1">
              {categories.map((item) => (
                <button
                  key={item}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-[10px] font-bold transition ${category === item ? 'bg-cyan-500 text-white' : 'bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]'}`}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              {filtered.map((core) => (
                <button
                  key={core.id}
                  className={`group w-full rounded-xl border p-3 text-left transition ${core.id === selected.id ? 'border-cyan-400/50 bg-cyan-500/10' : 'border-transparent hover:border-[var(--border)] hover:bg-[var(--surface-2)]'}`}
                  onClick={() => setSelectedId(core.id)}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${core.id === selected.id ? 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]' : 'bg-[var(--border)] group-hover:bg-cyan-400'}`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">{core.title}</div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-[var(--muted)]">
                        <span>{core.category}</span>
                        <span
                          className={`mono rounded px-1.5 py-0.5 ${lintResults.get(core.id)!.errors === 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}
                          aria-label={`Lint score ${lintResults.get(core.id)!.score}, ${lintResults.get(core.id)!.errors} errors`}
                        >
                          L{lintResults.get(core.id)!.score}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            {filtered.length === 0 && (
              <p className="py-8 text-center text-xs text-[var(--muted)]">No matching cores.</p>
            )}
          </aside>
          <section className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-cyan-500">
                  <Terminal size={13} /> {selected.category}
                </div>
                <h2 className="text-2xl font-black tracking-tight sm:text-3xl">{selected.title}</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
                  {selected.description}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                <span className="h-2 w-2 rounded-full bg-emerald-400" /> synthesizable{' '}
                <span className="ml-2 h-2 w-2 rounded-full bg-cyan-400" /> modeled
              </div>
            </div>
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_330px]">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold">Signal topology</h3>
                  <span className="mono text-[10px] text-[var(--muted)]">VIEWBOX 660 × AUTO</span>
                </div>
                <SignalDiagram core={selected} />
              </div>
              <Parameterizer core={selected} />
            </div>
            <CodeExplorer core={selected} />
          </section>
        </div>
      </main>
      <footer className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] px-4 py-5 text-[10px] text-[var(--muted)] sm:px-7">
        <span>MIT licensed · TinySilicon-RTL</span>
        <span className="mono">RTL → golden model → Vitest → catalog</span>
      </footer>
    </div>
  );
}
