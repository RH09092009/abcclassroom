import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '@/utils/helpers';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

const ToastContextVal = { toasts: [] as Toast[], add: (_t: Omit<Toast, 'id'>) => {}, remove: (_id: string) => {} };

// simple global store
let toastStore: Toast[] = [];
let listeners: (() => void)[] = [];

function notify() {
  listeners.forEach((l) => l());
}

export function toast(message: string, type: ToastType = 'info') {
  const id = Math.random().toString(36).slice(2);
  toastStore = [...toastStore, { id, type, message }];
  notify();
  setTimeout(() => {
    toastStore = toastStore.filter((t) => t.id !== id);
    notify();
  }, 4000);
}

export function ToastContainer() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const l = () => setTick((t) => t + 1);
    listeners.push(l);
    return () => {
      listeners = listeners.filter((x) => x !== l);
    };
  }, []);

  const remove = useCallback((id: string) => {
    toastStore = toastStore.filter((t) => t.id !== id);
    notify();
  }, []);

  const icons = {
    success: <CheckCircle2 className="h-5 w-5 text-success-500" />,
    error: <XCircle className="h-5 w-5 text-error-500" />,
    warning: <AlertCircle className="h-5 w-5 text-warning-500" />,
    info: <Info className="h-5 w-5 text-primary-500" />,
  };

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm">
      {toastStore.map((t) => (
        <div
          key={t.id}
          className={cn(
            'flex items-start gap-3 rounded-xl bg-white px-4 py-3 shadow-float ring-1 ring-ink-200 animate-slide-up',
          )}
        >
          {icons[t.type]}
          <p className="flex-1 text-sm font-medium text-ink-800">{t.message}</p>
          <button onClick={() => remove(t.id)} className="text-ink-400 hover:text-ink-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
