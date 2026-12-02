// Tell an assistant what this screen shows, in words (the SDK's `SL.ai.content.provide`).
//
// A host's guide asks when it needs to: by message when this app is in a frame, directly when it is a
// component in the host's own page. Either way the SDK calls the handler given here, which answers from
// what the screen has already read: it never waits on the network, because the host gives it well under a
// second. With an SDK that has no such call (an older host's copy), nothing is registered and nothing breaks.
//
// The answer carries words only. Which piece of the site is on screen is the host's to say: it knows, and
// fills that in itself.
import { useEffect, useRef } from 'react';
import * as SL from '@proveanything/smartlinks';
import type { ScreenWords } from '@/lib/guideText';

type Provide = (handler: () => { title?: string | null; content?: string | null } | null) => () => void;

/** `build` is called each time the guide asks, so it always describes the screen as it is then. Null: nothing to say. */
export function useGuideContent(build: () => ScreenWords | null) {
  const latest = useRef(build);
  useEffect(() => {
    latest.current = build;
  });

  useEffect(() => {
    let stop: (() => void) | undefined;
    try {
      const provide = (SL as unknown as { ai?: { content?: { provide?: Provide } } }).ai?.content?.provide;
      if (typeof provide !== 'function') return undefined;
      stop = provide(() => {
        try {
          const words = latest.current();
          return words && words.content ? { title: words.title || null, content: words.content } : null;
        } catch {
          // A screen that can't describe itself says nothing: the host falls back to the page's own text.
          return null;
        }
      });
    } catch {
      return undefined;
    }
    return () => {
      try {
        stop?.();
      } catch {
        /* already gone */
      }
    };
  }, []);
}
