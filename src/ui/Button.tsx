import type { ComponentProps } from 'react';

type Props = ComponentProps<'button'> &
  (
    | { variant?: 'primary' | 'secondary' }
    /** Square button that only shows an icon, so it needs a name. */
    | { variant: 'icon'; 'aria-label': string }
  );

const styles = {
  primary: 'rounded-full bg-sun px-6 py-3 text-lg font-bold',
  secondary: 'rounded-control border border-line bg-white px-4 py-2 font-semibold hover:bg-tray',
  icon: 'size-11 shrink-0 rounded-control border border-line bg-white hover:bg-tray',
};

export function Button({ variant = 'secondary', className = '', type = 'button', ...props }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 text-ink disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
