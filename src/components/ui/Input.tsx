import { InputHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/helpers';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
  icon?: ReactNode;
}

export function Input({ label, error, icon, className, ...props }: InputProps) {
  return (
    <div>
      {label && <label className="mb-1.5 block text-sm font-medium text-ink-700">{label}</label>}
      <div className="relative">
        {icon && <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400">{icon}</div>}
        <input
          className={cn(
            'w-full rounded-xl ring-1 ring-ink-200 bg-white px-4 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 transition-all focus:ring-2 focus:ring-primary-500 focus:outline-none',
            icon ? 'pl-10' : '',
            error && 'ring-error-300 focus:ring-error-500',
            className,
          )}
          {...props}
        />
      </div>
      {error && <p className="mt-1 text-xs font-medium text-error-600">{error}</p>}
    </div>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | null;
}

export function Textarea({ label, error, className, ...props }: TextareaProps) {
  return (
    <div>
      {label && <label className="mb-1.5 block text-sm font-medium text-ink-700">{label}</label>}
      <textarea
        className={cn(
          'w-full rounded-xl ring-1 ring-ink-200 bg-white px-4 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 transition-all focus:ring-2 focus:ring-primary-500 focus:outline-none resize-y',
          error && 'ring-error-300 focus:ring-error-500',
          className,
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs font-medium text-error-600">{error}</p>}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string | null;
  children: ReactNode;
}

export function Select({ label, error, className, children, ...props }: SelectProps) {
  return (
    <div>
      {label && <label className="mb-1.5 block text-sm font-medium text-ink-700">{label}</label>}
      <select
        className={cn(
          'w-full rounded-xl ring-1 ring-ink-200 bg-white px-4 py-2.5 text-sm text-ink-900 transition-all focus:ring-2 focus:ring-primary-500 focus:outline-none',
          error && 'ring-error-300 focus:ring-error-500',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs font-medium text-error-600">{error}</p>}
    </div>
  );
}
