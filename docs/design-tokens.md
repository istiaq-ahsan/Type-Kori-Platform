# Design Tokens

Default theme: **Midnight Neon**. Other theme values are proposals.

## Colors
| Token | Midnight Neon | Paper | Terminal | Sakura |
| --- | --- | --- | --- | --- |
| bg | #0E1018 | #F7F1E3 | #050806 | #FFF4F6 |
| surface | #171A26 | #EFE7D3 | #0D1410 | #FFE6EB |
| untyped | #7A829E | #6F6757 | #5C8A68 | #8C6670 |
| typed | #E8EAF2 | #1F1B16 | #D6FFE0 | #3A2229 |
| accent | #7C6CFF | #5B46D9 | #39FF88 | #B83A68 |
| highlight | #2EE6C5 | #0F766E | #B8FF5C | #7A4FB5 |
| error | #FF5C7A | #C0264A | #FF6B6B | #B3261E |

Check contrast before release, especially button text on accent.

## src/styles/tokens.css
```css
:root {
  --bg: #0E1018; --surface: #171A26; --untyped: #7A829E; --typed: #E8EAF2;
  --accent: #7C6CFF; --highlight: #2EE6C5; --error: #FF5C7A;

  --font-mono: "JetBrains Mono", ui-monospace, monospace;
  --font-ui: "Inter", system-ui, sans-serif;
  --font-display: "Space Grotesk", system-ui, sans-serif;
}
[data-theme="paper"] {
  --bg: #F7F1E3; --surface: #EFE7D3; --untyped: #6F6757; --typed: #1F1B16;
  --accent: #5B46D9; --highlight: #0F766E; --error: #C0264A;
}
[data-theme="terminal"] {
  --bg: #050806; --surface: #0D1410; --untyped: #5C8A68; --typed: #D6FFE0;
  --accent: #39FF88; --highlight: #B8FF5C; --error: #FF6B6B;
}
[data-theme="sakura"] {
  --bg: #FFF4F6; --surface: #FFE6EB; --untyped: #8C6670; --typed: #3A2229;
  --accent: #B83A68; --highlight: #7A4FB5; --error: #B3261E;
}
```

## Tailwind mapping (v4)
```css
@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-untyped: var(--untyped);
  --color-typed: var(--typed);
  --color-accent: var(--accent);
  --color-highlight: var(--highlight);
  --color-error: var(--error);
}
```

## Scale
| Group | Values |
| --- | --- |
| Spacing | 4, 8, 12, 16, 24, 32, 48, 64 px |
| Radius | sm 6, md 10, lg 16 px |
| Text | 14, 16, 20, 24, 32, 48 px |
| Typing text | 28 px, line-height 1.6 |
| Motion | fast 100, normal 200, slow 400 ms |

## Usage rules
- Practice page: no glow or particles.
- Game pages: glow, particles, light screen shake.
- Errors get an underline as well as color.
- Respect `prefers-reduced-motion`.
