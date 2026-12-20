import { Switch as RadixSwitch } from 'radix-ui';
import { useId } from 'react';

interface Props {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  help?: string;
  disabled?: boolean;
}

export function Switch({ label, checked, onChange, help, disabled }: Props) {
  const id = useId();
  return (
    <div>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <label htmlFor={id} className="flex-1 cursor-pointer content-center self-stretch py-1">
          {label}
        </label>
        <RadixSwitch.Root
          id={id}
          checked={checked}
          onCheckedChange={onChange}
          disabled={disabled}
          aria-describedby={help ? `${id}-help` : undefined}
          className="group flex h-11 w-14 shrink-0 items-center justify-center rounded-full disabled:opacity-50"
        >
          <span className="flex h-7 w-12 items-center rounded-full border-2 border-ink bg-white px-0.5 group-data-[state=checked]:bg-sun">
            <RadixSwitch.Thumb className="block size-5 rounded-full bg-ink data-[state=checked]:translate-x-5" />
          </span>
        </RadixSwitch.Root>
      </div>
      {help && (
        <p id={`${id}-help`} className="text-sm">
          {help}
        </p>
      )}
    </div>
  );
}
