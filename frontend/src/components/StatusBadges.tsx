import type { GapClassification, StepStatus } from '@proxygap/shared';

export const PROFICIENCY_LABELS: Record<number, string> = {
  0: '0 · None',
  1: '1 · Beginner',
  2: '2 · Intermediate',
  3: '3 · Advanced',
  4: '4 · Expert',
};

export function ClassificationBadge({ classification }: { classification: GapClassification }) {
  const styles: Record<GapClassification, { label: string; cls: string }> = {
    covered: {
      label: 'Covered',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    direct_transfer: {
      label: 'Quick Bridge',
      cls: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    adaptable: {
      label: 'Adaptable',
      cls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    net_new: {
      label: 'Net-New Gap',
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
    },
  };
  const item = styles[classification];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.cls}`}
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
