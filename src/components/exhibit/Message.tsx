// What a page says when it has nothing to draw: plainly, with a way forward when there is one.
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const Message = ({ icon, title, body, action, small }: { icon: ReactNode; title: string; body?: string; action?: ReactNode; small?: boolean }) => (
  <div className={cn('mx-auto flex max-w-md flex-col items-center justify-center gap-3 px-6 text-center', small ? 'py-10' : 'min-h-[50vh] py-12')}>
    <div className="text-muted-foreground">{icon}</div>
    {small ? (
      <p className="m-0 text-base font-medium text-foreground">{title}</p>
    ) : (
      <h1 className="m-0 text-xl font-semibold text-foreground">{title}</h1>
    )}
    {body && <p className="m-0 text-sm leading-relaxed text-muted-foreground">{body}</p>}
    {action}
  </div>
);

export const ActionButton = ({ onClick, children, quiet }: { onClick: () => void; children: ReactNode; quiet?: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      'inline-flex h-10 items-center gap-2 rounded-md px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
      quiet ? 'border border-border bg-background text-foreground hover:border-primary/60' : 'bg-primary text-primary-foreground hover:bg-primary/90',
    )}
  >
    {children}
  </button>
);
