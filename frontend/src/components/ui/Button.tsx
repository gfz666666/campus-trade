import { ButtonHTMLAttributes } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...props }: Props) {
  const base = 'rounded-lg font-medium transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center';
  const variants = {
    primary: 'bg-[#F0B90B] text-black hover:bg-[#F8D33A]',
    secondary: 'bg-[#2B3139] text-[#EAECEF] hover:bg-[#3B434D]',
    ghost: 'text-[#EAECEF] hover:bg-[#2B3139]',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}
