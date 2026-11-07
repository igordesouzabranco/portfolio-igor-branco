## Visual Direction: authentic terminal (redesign)

Goal: make every terminal on the site look like a real terminal and drop the generic "AI template" look. **Visual changes only. No functional change.**

### Where to work
- Prefer `assets/css/style.css` (single stylesheet). Use `::before`/`::after` and extra classes for decorative things like the colored prompt.
- Touch `index.html` only for purely decorative markup (e.g. `<span>` wrappers for prompt colors). Never rename or remove IDs, classes or `data-*` attributes used by JS.
- Do not edit logic in `script.js`, `msg.js` or `github.js`. The typing effect, modal (`projectData`), form, scroll listener and GitHub fetch stay exactly as they are.

### Overrides to the rules above
- **Content Language:** site-written messages stay pt-BR. Real command names and real output formats (`git log`, `ls`, `npm`, `HEAD -> master`, commit hashes) may stay as in a real terminal.
- **Fonts:** still Fira Code only. Do not add any other font.
- **Hero name animation:** keep the cyclic 2.5s linear mechanism (not ping-pong), but swap the colors for the palette's ANSI colors (green→blue→magenta→red→yellow→green).
- **New libraries:** only via CDN, always with `defer`, and only if they don't touch existing logic. Do NOT migrate to xterm.js (it would replace the typing JS).

### Palette (Tokyo Night, as CSS variables in `:root`)
`--bg #1a1b26`, `--fg #c0caf5`, `--selection #283457`, `--comment #565f89`, `--blue #7aa2f7`.
Remaining ANSI colors (normal and bright): https://tokyonight.org/palette/
No hardcoded color values outside `:root`.

### Look and feel
- Window: no macOS-style colored dots, no glow, no outer shadow, border radius max 4px, simple Linux-style title bar (`igor@dev: ~/portfolio`).
- Forbidden: neon green, gradients, glassmorphism, animated gradient on hover.
- Text: Fira Code ~14px, line-height ~1.25, no letter-spacing.
- Prompt: `igor@dev:~/portfolio$` (user green, host blue, path cyan). No generic `> _`.
- Cursor: solid block, blinking with `steps(1)`. Text selection uses `--selection`.
- Output colors like a real terminal: git hash yellow, `(HEAD -> master)` cyan/green, errors red, `[ OK ]` green.
- Section titles and `//` comments must not look like a template (e.g. `$ ls skills/`), keeping the existing content text.
- Hover: color inversion (background = fg, text = bg) or a 1px blue border. Skill bars, if any, use blocks (████░░) or a flat border.
- Thin terminal-style scrollbar, solid 1px borders.
- Keep the animations toggle and `prefers-reduced-motion` working for every new animation (cursor blink included).

### Before delivering
1. Before/after screenshots at 1440px and 390px.
2. Test: animations toggle, project modal (click + ESC), contact form, `#now` section (including the loading and error states), Shift x3 easter egg, mobile hamburger, 404 page.
3. If anything breaks, revert that part.
4. List the files changed.