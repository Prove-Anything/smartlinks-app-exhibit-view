// An exhibit's own icon. Core Exhibits saves it as Font Awesome classes ("fa-light fa-landmark"), and the
// host's page is what loads Font Awesome (Portal does). Where it isn't loaded, the classes would draw
// nothing, so the exhibit's kind's icon is shown instead: a card is never left with a blank square.
import { useEffect, useState, type ReactNode } from 'react';

let known = false;

/** Is Font Awesome on this page? Asked of the page itself, so it works for a script kit and a font kit. */
const detect = (): boolean => {
  if (known) return true;
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return false;
  try {
    if ('FontAwesome' in window) return (known = true);
    const probe = document.createElement('i');
    probe.className = 'fa-solid fa-circle';
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    const family = window.getComputedStyle(probe).fontFamily;
    probe.remove();
    return (known = /font ?awesome/i.test(family));
  } catch {
    return false;
  }
};

/** True once Font Awesome is there. It is often loaded a moment after the page, so it is looked for again. */
const useFontAwesome = (): boolean => {
  const [there, setThere] = useState(detect);
  useEffect(() => {
    if (there) return;
    const timers = [300, 1200, 3500].map((ms) => window.setTimeout(() => detect() && setThere(true), ms));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [there]);
  return there;
};

/**
 * The icon, or `fallback` where it can't be drawn. Font Awesome's script swaps the <i> for an <svg>
 * behind React's back, so the <i> sits in a span of its own that React replaces whole when the icon changes.
 */
export const ExhibitIcon = ({ classes, fallback }: { classes?: string; fallback: ReactNode }) => {
  const there = useFontAwesome();
  if (!classes || !there) return <>{fallback}</>;
  return (
    <span key={classes} className="inline-flex items-center justify-center leading-none" aria-hidden>
      <i className={classes} />
    </span>
  );
};
