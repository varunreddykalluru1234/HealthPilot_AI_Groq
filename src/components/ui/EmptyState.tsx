import { type ReactNode } from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <div className="w-14 h-14 rounded-2xl bg-slate-100/80 border border-slate-200/60 flex items-center justify-center text-[#64748B] mb-3.5">
        {icon || <Inbox className="w-7 h-7" />}
      </div>
      <h3 className="font-heading font-semibold text-[#0F172A] mb-1">{title}</h3>
      {description && <p className="text-sm text-[#64748B] max-w-sm mb-4 leading-relaxed">{description}</p>}
      {action}
    </div>
  );
}

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`skeleton-shimmer rounded-xl ${className}`} />;
}
