# Design, Motion & Interaction Reference Registry

Curated external references for UI polish, motion choreography, and interaction engineering in TrailGuard.
*(Note: None of these sites provide an official MCP server or Agent Marketplace plugin; agents should use `search_web` or the browser subagent to inspect specific public patterns when needed.)*

## Reference Sites

| Site | Primary Focus | When to Consult |
| :--- | :--- | :--- |
| https://osmo.supply | Motion components, GSAP/CSS interaction recipes, creative layouts | Scroll choreography, reveal timing, button/nav micro-interactions |
| https://details.so | Polished UI & micro-interaction craft details | Hover states, focus feedback, subtle transitions, card polish |
| https://annnimate.com | Animation patterns & ready-to-adapt motion concepts | Theme transitions, modal entrances, stateful feedback cues |
| https://smooothy.federic.ooo | Smooth inertial slider / carousel mechanics | Optional carousel/story strip interactions (ask before installing any package) |
| https://maxibestof.one | Curated web design & layout gallery | Landing page pacing, visual hierarchy, editorial typography balance |

## TrailGuard Adaptation Rules (Mandatory)

1. **Performance First:** Adapt effects using native CSS, View Transitions API, or Web Animations API (`transform`, `opacity`, `clip-path`) whenever possible — avoid adding heavy animation libraries.
2. **Reduced Motion:** Every adapted animation must honor `@media (prefers-reduced-motion: reduce)` with instant or zero-motion fallback.
3. **Color Standards:** Translate all palette inspiration strictly to OKLCH tokens (`.agents/rules/color-standards.md`) — never copy raw `rgba()` or `hsla()`.
4. **Anti-Slop Guardrail:** Do not import pinging pill eyebrows, spinning border beams, full-page 60 FPS canvas orbs, or fake sci-fi HUD jargon (`.agents/rules/anti-slop-ui.md`).
5. **Approval Gate:** Never install third-party packages (e.g., `smooothy`) without explicit user approval (`.agents/rules/guardrails.md`).
