'use client';

import { useCallback, useEffect, useRef } from 'react';

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
};
declare global {
  interface Window { turnstile?: TurnstileApi }
}

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/**
 * Cloudflare Turnstile for the check form: proves a person (not a script) asked for the check, so bots
 * can't use up the day's checks. Without a site key it does nothing and getToken() returns ''.
 */
export function useTurnstile(siteKey: string) {
  const ref = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const token = useRef<string | null>(null);
  const waiters = useRef<((t: string | null) => void)[]>([]);

  useEffect(() => {
    if (!siteKey || !ref.current) return;
    const render = () => {
      if (!ref.current || widget.current !== null || !window.turnstile) return;
      widget.current = window.turnstile.render(ref.current, {
        sitekey: siteKey,
        action: 'check',
        size: 'flexible',
        callback: (t: string) => {
          token.current = t;
          const w = waiters.current;
          waiters.current = [];
          w.forEach((resolve) => resolve(t));
        },
        'expired-callback': () => { token.current = null; },
        'error-callback': () => { token.current = null; },
      });
    };
    if (window.turnstile) { render(); return; }
    let script = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', render);
    return () => script?.removeEventListener('load', render);
  }, [siteKey]);

  /** A fresh single-use token, waiting up to 15 seconds for the widget; '' without Turnstile. */
  const getToken = useCallback(async () => {
    if (!siteKey) return '';
    const t = token.current ?? await new Promise<string | null>((resolve) => {
      waiters.current.push(resolve);
      setTimeout(() => resolve(null), 15_000);
    });
    token.current = null;
    if (widget.current !== null) window.turnstile?.reset(widget.current); // tokens work once
    return t ?? '';
  }, [siteKey]);

  return { ref, getToken };
}
