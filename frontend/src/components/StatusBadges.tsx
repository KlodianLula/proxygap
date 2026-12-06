import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { GapClassification, StepStatus } from '@proxygap/shared';

export const PROFICIENCY_LABELS: Record<number, string> = {
  0: '0 · None',
  1: '1 · Beginner',
  2: '2 · Intermediate',
  3: '3 · Advanced',
  4: '4 · Expert',
};

export const SHORT_LEVEL_LABELS: Record<number, string> = {
  1: 'Beg',
  2: 'Int',
  3: 'Adv',
  4: 'Exp',
};

export function ClassificationBadge({ classification }: { classification: GapClassification }) {
  const styles: Record<GapClassification, { label: string; cls: string }> = {
    covered: {
      label: 'Covered',
      cls: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30',
    },
    direct_transfer: {
      label: 'Quick Bridge',
      cls: 'bg-sky-500/10 text-sky-700 border-sky-500/30',
    },
    adaptable: {
      label: 'Adaptable',
      cls: 'bg-indigo-500/10 text-indigo-700 border-indigo-500/30',
    },
    net_new: {
      label: 'Net-New Gap',
      cls: 'bg-amber-500/10 text-amber-800 border-amber-500/30',
    },
  };
  const item = styles[classification];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${item.cls}`}
    >
      {item.label}
    </span>
  );
}

export function StepStatusBadge({ status }: { status: StepStatus }) {
  const styles: Record<StepStatus, { label: string; cls: string }> = {
    completed: {
      label: 'Completed',
      cls: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    },
    ready: {
      label: 'Ready',
      cls: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    },
    in_progress: {
      label: 'In Progress',
      cls: 'bg-sky-100 text-sky-800 border-sky-300',
    },
    locked: {
      label: 'Locked',
      cls: 'bg-slate-100 text-slate-600 border-slate-300',
    },
  };
  const item = styles[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${item.cls}`}
    >
      {item.label}
    </span>
  );
}

export function CodeSnippetCard({
  label,
  accent,
  code,
}: {
  label: string;
  accent: 'dart' | 'kotlin';
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in headless environments
    }
  }

  return (
    <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100 shadow-xs">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span
          className={`text-[11px] font-bold uppercase tracking-wider ${
            accent === 'dart' ? 'text-sky-400' : 'text-emerald-400'
          }`}
        >
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${label} snippet`}
          className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}
