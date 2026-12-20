import { ChevronDown } from 'lucide-react';
import { Collapsible } from 'radix-ui';
import type { ReactNode } from 'react';

interface Props {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function Disclosure({ title, defaultOpen, children }: Props) {
  return (
    <Collapsible.Root defaultOpen={defaultOpen} className="border-t border-line">
      <h2 className="text-lg">
        <Collapsible.Trigger className="group flex min-h-12 w-full items-center justify-between gap-2 text-left">
          {title}
          <ChevronDown aria-hidden className="shrink-0 group-data-[state=open]:rotate-180" />
        </Collapsible.Trigger>
      </h2>
      <Collapsible.Content className="pb-4">{children}</Collapsible.Content>
    </Collapsible.Root>
  );
}
