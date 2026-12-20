import { Minus, Plus } from 'lucide-react';
import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { useT } from '../i18n';
import { Button } from './Button';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Shown before the label, for example a terrain icon. */
  icon?: ReactNode;
}

export function Stepper({ label, value, min, max, onChange, icon }: Props) {
  const t = useT();
  const id = useId();
  const minus = useRef<HTMLButtonElement>(null);
  const plus = useRef<HTMLButtonElement>(null);
  const atMin = value <= min;
  const atMax = value >= max;

  // A button that vanishes at its limit must not take the keyboard focus with it.
  useLayoutEffect(() => {
    if (atMin && document.activeElement === minus.current) plus.current?.focus();
    if (atMax && document.activeElement === plus.current) minus.current?.focus();
  }, [atMin, atMax]);

  const set = (next: number) => {
    const clamped = Math.min(max, Math.max(min, next));
    if (clamped !== value) onChange(clamped);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    set(value + step);
  };

  return (
    <div role="group" aria-labelledby={id} onKeyDown={onKeyDown} className="flex min-h-11 items-center justify-between gap-3">
      <span className="flex items-center gap-2">
        {icon}
        <span id={id}>{label}</span>
      </span>
      <span className="flex items-center gap-1">
        <Button ref={minus} variant="icon" aria-label={t('common.decrease', { label })} className={atMin ? 'invisible' : ''} onClick={() => set(value - 1)}>
          <Minus aria-hidden size={20} />
        </Button>
        <output aria-live="polite" className="w-10 text-center text-lg font-bold tabular-nums">
          {value}
        </output>
        <Button ref={plus} variant="icon" aria-label={t('common.increase', { label })} className={atMax ? 'invisible' : ''} onClick={() => set(value + 1)}>
          <Plus aria-hidden size={20} />
        </Button>
      </span>
    </div>
  );
}
