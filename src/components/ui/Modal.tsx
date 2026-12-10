import { type ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: ReactNode;
}

const sizes = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({ open, onClose, title, subtitle, children, size = 'md', footer }: ModalProps) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; };
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 animate-fade-in" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs transition-opacity" onClick={onClose} />
      <div className={`relative bg-white rounded-2xl shadow-card-lg border border-slate-200/80 w-full ${sizes[size]} max-h-[92dvh] flex flex-col animate-slide-up overflow-hidden`}>
        <div className="flex items-start justify-between p-4 sm:p-5 border-b border-slate-100 flex-shrink-0 bg-white">
          <div className="min-w-0 pr-2">
            <h2 className="font-heading text-base sm:text-lg font-bold text-[#0F172A]">{title}</h2>
            {subtitle && <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 rounded-xl p-1.5 transition-colors cursor-pointer flex-shrink-0" aria-label="Close dialog">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto overflow-x-hidden flex-1 p-4 sm:p-5">{children}</div>
        {footer && <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-t border-slate-100 bg-slate-50/60 flex flex-wrap justify-end gap-2 sm:gap-3 flex-shrink-0">{footer}</div>}
      </div>
    </div>
  );
}
