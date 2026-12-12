import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';

// Slot composition follows the shadcn/ui Button pattern.
export function Button({ asChild, variant = 'primary', className = '', ...props }: ComponentProps<'button'> & {
  asChild?: boolean; variant?: 'primary' | 'secondary';
}) {
  const Component = asChild ? Slot.Root : 'button';
  return <Component className={['button', variant, className].filter(Boolean).join(' ')} {...props} />;
}
