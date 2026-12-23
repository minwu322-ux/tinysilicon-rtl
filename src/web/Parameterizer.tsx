import { type ReactElement, useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { IpCore } from '../catalog';

interface ParameterizerProps {
  readonly core: IpCore;
}

export function Parameterizer({ core }: ParameterizerProps): ReactElement {
  const [values, setValues] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const parameter of core.parameters) initial[parameter.name] = parameter.initial;
    return initial;
  });
  useEffect(() => {
    const next: Record<string, number> = {};
    for (const parameter of core.parameters) next[parameter.name] = parameter.initial;
    setValues(next);
  }, [core]);
  const instanceName = `u_${core.id}`;
  const parameterText = core.parameters
    .map((parameter) => `.${parameter.name}(${values[parameter.name] ?? parameter.initial})`)
    .join(', ');
  return (
    <section
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm"
      aria-label="IP parameterizer"
    >
      <div className="mb-4 flex items-center gap-2">
        <SlidersHorizontal size={17} className="text-[var(--accent)]" />
        <h2 className="text-sm font-bold">Parameterizer</h2>
        <span className="ml-auto rounded-full bg-cyan-500/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-500">
          elaboration safe
        </span>
      </div>
      <div className="space-y-5">
        {core.parameters.map((parameter) => {
          const value = values[parameter.name] ?? parameter.initial;
          return (
            <label key={parameter.name} className="block">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold">{parameter.label}</span>
                <span className="mono rounded-md bg-[var(--surface-2)] px-2 py-1 text-[var(--accent)]">
                  {parameter.name} = {value}
                </span>
              </div>
              <input
                className="h-1.5 w-full cursor-pointer accent-cyan-500"
                type="range"
                min={parameter.min}
                max={parameter.max}
                step="1"
                value={value}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    [parameter.name]: Number(event.currentTarget.value),
                  }))
                }
              />
              <div className="mt-1 flex justify-between text-[10px] text-[var(--muted)]">
                <span>{parameter.min}</span>
                <span>{parameter.max}</span>
              </div>
            </label>
          );
        })}
      </div>
      <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-[var(--muted)]">
          Instantiation preview
        </p>
        <code className="mono break-words text-[11px] text-[var(--text)]">
          {core.title.replaceAll(' ', '_').toLowerCase()} #({parameterText}) {instanceName} (...);
        </code>
      </div>
    </section>
  );
}
