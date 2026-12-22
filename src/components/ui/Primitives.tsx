import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap shrink-0 rounded-lg transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-2.5 text-sm',
  };
  const variants = {
    primary: 'bg-[#0F766E] text-white hover:bg-[#115E59]',
    accent: 'bg-[#C26B27] text-white hover:bg-[#A6581D]',
    secondary:
      'bg-white text-[#222A2A] border border-[#E5E3DC] hover:bg-[#F3F1EC]',
    ghost: 'text-[#596363] hover:text-[#222A2A] hover:bg-[#F3F1EC]',
    danger: 'bg-[#B43B3B] text-white hover:bg-[#942F2F]',
  };
  return (
    <button
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`bg-white border border-[#E5E3DC] rounded-xl ${className}`}
    >
      {children}
    </div>
  );
}

export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium text-[#222A2A]">
        {label}
        {required && <span className="text-[#C26B27] ml-0.5">*</span>}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-[#596363]">{hint}</span>}
    </label>
  );
}

const inputBase =
  'w-full bg-white border border-[#E5E3DC] rounded-lg px-3 py-2 text-sm text-[#222A2A] placeholder:text-[#8E9696] focus:border-[#0F766E] focus:outline-none transition-colors';

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputBase} ${props.className || ''}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputBase} ${props.className || ''}`} />;
}
