import { type ButtonHTMLAttributes, type ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const variants: Record<Variant, string> = {
  primary: 'bg-[#2563EB] text-white hover:bg-[#1D4ED8] active:bg-[#1E40AF] shadow-sm shadow-blue-600/20',
  secondary: 'bg-[#0F172A] text-white hover:bg-slate-800 active:bg-slate-900 shadow-sm',
  outline: 'border border-slate-200 text-[#0F172A] hover:border-[#2563EB]/40 hover:text-[#2563EB] hover:bg-blue-50/40 bg-white shadow-2xs',
  ghost: 'text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]',
  danger: 'bg-red-50 text-[#EF4444] hover:bg-red-100 border border-red-200',
};

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs sm:text-sm rounded-xl gap-1.5',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3 text-base rounded-xl gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  children,
  leftIcon,
  rightIcon,
  fullWidth,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  );
}
