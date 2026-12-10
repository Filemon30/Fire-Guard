import { useCallback, useEffect, useRef, useState } from "react";
import type { DashboardToast } from "@/store/types";

export function useToastQueue() {
  const [toasts, setToasts] = useState<DashboardToast[]>([]);
  const toastSequence = useRef(0);
  const toastTimers = useRef(new Map<number, number>());

  const dismissToast = useCallback((id: number) => {
    const timer = toastTimers.current.get(id);
    if (timer) window.clearTimeout(timer);
    toastTimers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: DashboardToast["tone"] = "info") => {
      const id = ++toastSequence.current;
      setToasts((current) => [...current.slice(-3), { id, message, tone }]);
      const timer = window.setTimeout(() => {
        toastTimers.current.delete(id);
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, 5400);
      toastTimers.current.set(id, timer);
    },
    [],
  );

  useEffect(() => {
    const timers = toastTimers.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return { toasts, dismissToast, pushToast };
}
