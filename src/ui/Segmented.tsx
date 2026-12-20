import { RadioGroup } from 'radix-ui';
import { useId, type ReactNode } from 'react';

export interface SegmentedOption<V extends string | number> {
  value: V;
  label: ReactNode;
  /** Needed when `label` is a drawing or an abbreviation. */
  ariaLabel?: string;
}

interface Props<V extends string | number> {
  label: string;
  value: V;
  options: SegmentedOption<V>[];
  onChange: (value: V) => void;
  hideLabel?: boolean;
  className?: string;
}

export function Segmented<V extends string | number>({ label, value, options, onChange, hideLabel, className = '' }: Props<V>) {
  const id = useId();
  return (
    <div className={className}>
      <div id={id} className={hideLabel ? 'sr-only' : 'mb-1 font-semibold'}>
        {label}
      </div>
      <RadioGroup.Root
        aria-labelledby={id}
        orientation="horizontal"
        value={String(value)}
        onValueChange={(next) => {
          const option = options.find((o) => String(o.value) === next);
          if (option) onChange(option.value);
        }}
        className="grid auto-cols-fr grid-flow-col gap-1 rounded-control border border-line bg-white p-1"
      >
        {options.map((option) => (
          <RadioGroup.Item
            key={option.value}
            value={String(option.value)}
            aria-label={option.ariaLabel}
            className="flex min-h-11 min-w-11 flex-col items-center justify-center rounded-[8px] px-2 text-center text-ink tabular-nums data-[state=checked]:bg-sun data-[state=checked]:font-bold"
          >
            {option.label}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  );
}
