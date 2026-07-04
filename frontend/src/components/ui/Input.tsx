import { InputHTMLAttributes, forwardRef } from 'react';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className = '', ...props }, ref) => (
    <input
      ref={ref}
      className={`bg-[#0B0E11] border border-[#2B3139] rounded-lg px-4 py-2.5 text-[#EAECEF] placeholder-[#5E6673] focus:outline-none focus:border-[#F0B90B] w-full ${className}`}
      {...props}
    />
  )
);
Input.displayName = 'Input';
