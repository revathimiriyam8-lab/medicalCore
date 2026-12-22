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

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${inputBase} ${props.className || ''}`} />;
}

export function StatusText({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'teal' | 'orange' | 'red' | 'neutral' | 'charcoal';
}) {
  const styles = {
    teal: 'text-[#0F766E]',
    orange: 'text-[#A6581D]',
    red: 'text-[#B43B3B]',
    charcoal: 'text-[#222A2A]',
    neutral: 'text-[#596363]',
  };
  return (
    <span className={`text-xs font-semibold whitespace-nowrap ${styles[tone]}`}>
      {label}
    </span>
  );
}

export function NoticeBanner({
  type,
  message,
  onDismiss,
}: {
  type: 'error' | 'success' | 'info';
  message: string;
  onDismiss?: () => void;
}) {
  const styles = {
    error: 'bg-[#FCF1F1] border-[#EBCACA] text-[#8F2A2A]',
    success: 'bg-[#EEF6F5] border-[#C5E0DC] text-[#0F5D57]',
    info: 'bg-[#FBF3EB] border-[#EDD8C2] text-[#8A4A18]',
  };
  return (
    <div
      role="status"
      className={`flex items-start gap-2.5 border rounded-lg px-3.5 py-2.5 text-sm ${styles[type]}`}
    >
      {type === 'error' ? (
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
      ) : (
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
      )}
      <span className="flex-1 leading-snug">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          aria-label="Dismiss message"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-xl',
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#182020]/50 p-4 no-print"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} bg-white border border-[#E5E3DC] rounded-xl max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E5E3DC]">
          <div>
            <h3 className="text-lg font-semibold text-[#222A2A]">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[#596363] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#596363] hover:text-[#222A2A] hover:bg-[#F3F1EC] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-14 px-6 text-center">
      <p className="text-sm font-semibold text-[#222A2A]">{title}</p>
      <p className="text-xs text-[#596363] mt-1.5 max-w-sm mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#EEF6F5] border border-[#E5E3DC] text-[#0F766E] p-6 text-center ${className}`}
      >
        <span className="text-sm font-medium">{fallbackTitle || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
