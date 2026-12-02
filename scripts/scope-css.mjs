// PostCSS plugin for the Sidekick screen's stylesheet (vite.config.mobile-admin.ts).
//
// Sidekick mounts the mobile-admin component inside its own page, so the app's CSS must not touch
// Sidekick's UI, and must not lose to it either:
//   - every rule is prefixed with the scope class (the wrapper MobileAdminContainer renders), and the
//     page-level selectors (:root, :host, html, body) become the scope itself — so Tailwind's theme
//     variables are defined on the wrapper, not the page;
//   - cascade layers are unwrapped: Tailwind 4 emits @layer theme/base/utilities, and any UNLAYERED
//     rule on the page (Sidekick's own Tailwind 3 build) beats any layered one regardless of
//     specificity, so a clash like .bg-card would always go Sidekick's way. Unlayered, the scoped rules
//     (one class more specific) win inside the screen, and only there.
// @keyframes, @font-face and @property are global by nature and left as they are.

const GLOBAL_AT_RULES = /^(-\w+-)?(keyframes|font-face|property|counter-style|font-feature-values|page)$/i;

/** One selector → its scoped form(s). */
function scopeSelector(sel, scope) {
  const s = sel.trim();
  if (!s || s.startsWith(scope)) return [s];
  // :root / :host / html / body → the scope element itself (the rest of the selector kept).
  const page = s.match(/^(:root|:host|html|body)(?![\w-])/);
  if (page) return [`${scope}${s.slice(page[0].length)}`];
  // The dark theme is switched by a .dark class on an ANCESTOR (the page) — or on the wrapper.
  const dark = s.match(/^\.dark(?![\w-])/);
  if (dark) {
    const rest = s.slice(dark[0].length);
    return [`.dark ${scope}${rest}`, `${scope}.dark${rest}`];
  }
  return [`${scope} ${s}`];
}

export default function scopeCss(scope) {
  return {
    postcssPlugin: "sl-scope-css",
    OnceExit(root) {
      // 1. Unwrap @layer blocks; drop @layer order statements.
      root.walkAtRules("layer", (at) => {
        if (at.nodes) at.replaceWith(at.nodes);
        else at.remove();
      });
      // 2. Prefix every rule outside global at-rules.
      root.walkRules((rule) => {
        for (let p = rule.parent; p && p.type !== "root"; p = p.parent) {
          if (p.type === "atrule" && GLOBAL_AT_RULES.test(p.name)) return;
        }
        rule.selectors = rule.selectors.flatMap((sel) => scopeSelector(sel, scope));
      });
    },
  };
}
scopeCss.postcss = true;
