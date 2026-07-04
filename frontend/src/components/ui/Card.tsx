import { HTMLAttributes } from 'react';

export function Card({ className = '', children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`bg-[#1E2329] rounded-xl border border-[#2B3139] p-4 ${className}`} {...props}>
      {children}
    </div>
  );
}
