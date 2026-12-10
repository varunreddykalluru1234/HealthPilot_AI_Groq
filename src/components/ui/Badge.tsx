import { type ReactNode } from 'react';

type BadgeVariant = 'teal' | 'blue' | 'amber' | 'red' | 'navy' | 'slate' | 'purple' | 'indigo' | 'green' | 'rose';

const variants: Record<BadgeVariant, string> = {
  teal:   'bg-[#F0FDFA] text-[#0F766E] border-[#CCFBF1]',
  blue:   'bg-[#EFF6FF] text-[#2563EB] border-[#DBEAFE]',
  amber:  'bg-amber-50 text-amber-700 border-amber-200/80',
  red:    'bg-red-50 text-[#EF4444] border-red-200/80',
  navy:   'bg-slate-100 text-[#0F172A] border-slate-200',
  slate:  'bg-slate-100 text-[#64748B] border-slate-200',
  purple: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
  green:  'bg-green-50 text-[#16A34A] border-green-200/80',
  rose:   'bg-rose-50 text-rose-700 border-rose-200/80',
};

export function Badge({ variant = 'slate', children, icon }: { variant?: BadgeVariant; children: ReactNode; icon?: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${variants[variant]}`}>
      {icon}
      {children}
    </span>
  );
}
