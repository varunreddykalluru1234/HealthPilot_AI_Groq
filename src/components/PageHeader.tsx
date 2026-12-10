import { type ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function PageHeader({ title, subtitle, icon, action }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-3.5 sm:gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        {icon && (
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-50 to-teal-50 border border-blue-100/80 text-[#2563EB] flex items-center justify-center flex-shrink-0 shadow-2xs">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="font-heading text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight truncate">{title}</h1>
          {subtitle && <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto flex-shrink-0">{action}</div>}
    </div>
  );
}
