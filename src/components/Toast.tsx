import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, X, XCircle } from 'lucide-react';
import { uid } from '@/utils/helpers';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = uid('toast-');
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-[#16A34A] flex-shrink-0" />,
    error: <XCircle className="w-5 h-5 text-[#EF4444] flex-shrink-0" />,
    warning: <AlertCircle className="w-5 h-5 text-[#F59E0B] flex-shrink-0" />,
    info: <Info className="w-5 h-5 text-[#2563EB] flex-shrink-0" />,
  };

  const borders = {
    success: 'border-l-[#16A34A]',
    error: 'border-l-[#EF4444]',
    warning: 'border-l-[#F59E0B]',
    info: 'border-l-[#2563EB]',
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-20 lg:bottom-5 right-4 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-start gap-3 bg-white/95 backdrop-blur-md rounded-xl shadow-card-lg border border-slate-200/80 border-l-4 ${borders[toast.type]} px-4 py-3 animate-slide-in-right pointer-events-auto`}
          >
            {icons[toast.type]}
            <p className="text-sm font-medium text-[#0F172A] flex-1">{toast.message}</p>
            <button onClick={() => removeToast(toast.id)} className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
