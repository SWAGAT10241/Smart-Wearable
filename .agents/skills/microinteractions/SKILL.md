---
name: microinteractions
description: 'Design the small details -- triggers, rules, feedback, loops and modes -- that separate good products from great ones. Use when the user mentions "microinteraction", "button feedback", "loading state", "toggle design", "animation detail", "state transitions", "input feedback", "the interface feels dead", "make the UI feel responsive", or "add polish to interactions". Also trigger when designing form-validation responses, progress indicators, confirmation dialogs, or any element where the user expects immediate feedback. Covers trigger design, state rules, feedback mechanisms, and progressive loops. For overall UI polish, see refactoring-ui. For affordance design, see design-everyday-things.'
license: MIT
metadata:
  author: wondelai
  version: "1.4.1"
---

# Microinteractions Framework

Design the tiny, contained product moments users touch every day -- toggles, password fields, loading indicators, pull-to-refresh, like buttons. Based on Dan Saffer's four-part structure (Trigger, Rules, Feedback, Loops & Modes), this framework turns invisible details into the polish that separates forgettable products from beloved ones.

## Core Principle

**The difference between a product you tolerate and a product you love is almost always in the microinteractions.** A microinteraction is a contained moment built around a single use case -- changing a setting, syncing data, picking a password -- so small that users rarely think about it consciously, but they feel it. Every microinteraction follows the same four-part structure: a Trigger initiates it, Rules determine what happens, Feedback shows what is happening, and Loops & Modes define its long-term behavior.

## Scoring

**Goal: 10/10.** Score by how many of the 8 Quick Diagnostic rows the microinteraction passes — `score = round(passed / 8 × 10)`, then read the band:
- **9-10** = passes all 8 rows: deliberate discoverable trigger with visible states, simple predictable rules, sub-100ms feedback scaled to event significance, evolves over time, mode-free or mode-visible, learnable without help.
- **5-6** = 4-5 rows pass: it works but has a generic feel -- e.g. feedback exists but is uniform, or the trigger lacks distinct states.
- **<=3** = 2 or fewer rows pass: missing feedback, invisible triggers, or hidden modes that break trust.

Always state the current score, which diagnostic rows failed, and the specific fix for each.

## The Microinteraction Structure

Six areas of focus for designing world-class microinteractions. See [references/case-studies.md](references/case-studies.md) when you want a full four-part breakdown of a real pattern -- form submission, toggle/switch, pull-to-refresh, loading states, and notifications, each from first use through edge cases.

### 1. Triggers

**Core concept:** The trigger initiates a microinteraction -- manual (tap, click, swipe, voice command) or system-initiated (time, location, incoming data, error state). It is the front door of every microinteraction.

**Why it works:** A trigger's prominence and labeling set the user's expectation before they act -- a button that reads "Delete" in red signals an irreversible, high-stakes outcome, so feedback that follows feels predictable rather than surprising.

**Key insights:**
- A trigger must communicate three things: that it exists, what it does, and what state it is in
- Match trigger prominence to action importance -- high-stakes actions need prominent triggers
- Pair invisible triggers (gestures, shake, proximity) with a visible alternative for discoverability
- Make trigger states -- default, hover, active, disabled, loading -- visually distinct

**Product applications:**

| Context | Application | Example |
|---------|-------------|---------|
| **Toggle controls** | Manual trigger with binary state | iOS Wi-Fi switch: tap to toggle, position shows state |
| **Pull-to-refresh** | Hidden gesture with visible affordance | Pull past threshold triggers refresh animation |
| **System alerts** | System trigger on condition met | Low battery notification at 20% threshold |

**Ethical boundary:** Never hide critical triggers behind gestures or invisible interactions without a visible fallback.

See: [references/trigger-design.md](references/trigger-design.md) for trigger affordances, states, placement, and reducing trigger complexity.

### 2. Rules

**Core concept:** Rules define what happens once a microinteraction is triggered -- the sequence of events, constraints, processing, and ending. Users never see rules directly, but they feel when rules are wrong.

**Why it works:** Rules create the mental model users build about how the interaction works. Consistent rules that match expectations feel natural; violations -- a toggle that does not toggle, a slider that jumps in value -- destroy trust.

**Key insights:**
- Define the goal of the microinteraction first, then derive rules from it
- Match existing mental models and platform conventions
- Constrain inputs to prevent errors: limit character counts, set value ranges, enforce formats
- Handle edge cases explicitly: zero, maximum, repeated triggers, interruption

**Product applications:**

| Context | Application | Example |
|---------|-------------|---------|
| **Password strength** | Rules evaluate input in real-time | Meter updates as user types; color shifts red to green |
| **Character counter** | Rule constrains and shows remaining | Twitter/X: counter decreases, turns red at limit |
| **Undo action** | Rule sets time window for reversal | Gmail "Undo send" available for 30 seconds |

**Ethical boundary:** Keep rules transparent and predictable -- never hide rules that manipulate behavior, such as making unsubscribe harder than subscribe.

See: [references/rules-and-state.md](references/rules-and-state.md) for state management, constraints, error states, and edge cases.

### 3. Feedback

**Core concept:** Feedback communicates the rules to the user, answering "What is happening right now?" -- visually (color, animation, movement), aurally (clicks, chimes), or haptically (vibration). Show only what matters: minimal, meaningful, contextual.

**Why it works:** Without feedback, users cannot tell if their action registered or the system is working, so they retap, abandon, or distrust the result. Feedback is what converts an invisible system state into a perceived response.

**Key insights:**
- Feedback must be immediate -- under 100ms for direct manipulation
- Use the least noticeable feedback that still communicates, and prefer animating existing elements (the button itself, not a separate toast)
- Scale feedback to event significance: small action = small feedback, big result = big feedback
- Visual feedback is primary; audio and haptic are supplementary, never the only channel
- Progress indicators reduce perceived wait time even when actual time is unchanged

**Product applications:**

| Context | Application | Example |
|---------|-------------|---------|
| **Button press** | Visual state change on click | Button depresses, color shifts, text becomes "Saving..." |
| **Form validation** | Inline feedback as user types | Green checkmark next to valid email field |
| **Error state** | Contextual error near the source | Red border on field + "Password must be 8+ characters" |

**Ethical boundary:** Keep feedback honest -- no fake progress bars, manipulative countdowns, or deceptive completion percentages.

See: [references/feedback-patterns.md](references/feedback-patterns.md) for feedback channels, timing, and preventing overload.

### 4. Loops and Modes

**Core concept:** Loops are the meta-rules over time -- does the interaction change after the 100th use, expire, adapt? Modes are forks in the rules where the same control temporarily behaves differently (edit mode vs. view mode).

**Why it works:** Thoughtful loops let microinteractions mature gracefully -- reducing friction for power users while staying discoverable for new ones. Modes, used sparingly, let one control serve multiple purposes without cluttering the interface.

**Key insights:**
- Open loops continue until explicitly stopped (a repeating alarm); closed loops run once and end (a timer)
- Long loops change the interaction over time: first use shows a tooltip; the 50th does not
- Progressive reduction: strip away scaffolding as users demonstrate mastery
- Modes are dangerous -- they violate "same action, same result"; minimize them and make the current mode highly visible (Caps Lock indicator, edit banner)

**Product applications:**

| Context | Application | Example |
|---------|-------------|---------|
| **Onboarding tooltips** | Long loop removes hints after N uses | First 3 sessions show "Swipe to archive"; then stop |
| **Alarm clock** | Open loop repeats until disabled | Fires every weekday at 7am until toggled off |
| **Text editing** | Mode: view vs. edit | Banner reads "Editing" with a "Done" button to exit |

**Ethical boundary:** Loops should benefit the user, not the business -- never adapt loops to ramp up notifications or make opt-outs progressively harder.

See: [references/loops-modes.md](references/loops-modes.md) for long loops, mode errors, and progressive complexity.

### 5. Signature Moments

**Core concept:** A signature moment is a microinteraction so distinctive it becomes part of the product's identity -- the Facebook Like, slide-to-unlock, Slack's loading messages. Every product should have one or two; not every interaction should be one.

**Why it works:** Signature moments create emotional memory and make products feel crafted rather than assembled. They are what users demonstrate first when describing your product to others.

**Key insights:**
- Put signature moments on frequent, visible actions -- not buried settings
- Functional first, delightful second -- never sacrifice usability for novelty
- Animation, sound, and copy are the three most common tools
- Align with brand personality: playful brands get playful moments
- Apply the removal test: if users would not miss it, it is decoration, not signature

**Product applications:**

| Context | Application | Example |
|---------|-------------|---------|
| **Social reaction** | Animated response to engagement | Facebook Like: thumbs-up animates with particles |
| **Loading state** | Branded waiting experience | Slack: rotating quotes during load |
| **Completion** | Celebratory confirmation | Stripe payment: animated checkmark with confetti |

**Ethical boundary:** Never block input or the next step behind a non-skippable celebration animation -- let the user tap through the confetti to proceed.

See: [references/signature-moments.md](references/signature-moments.md) for when to invest and making mundane interactions delightful.

### 6. Reducing and Simplifying

**Core concept:** The best microinteraction is barely noticed because it is so simple and fast. Reduce (fewer options, steps, decisions), then simplify what remains until it feels effortless.

**Why it works:** Every option, field, and decision adds cognitive load -- users do not want to configure a toggle, they want it to work. The most elegant microinteractions have zero configuration, one action, and immediate results.

**Key insights:**
- If a microinteraction needs instructions, it is too complex
- Remove options with smart defaults -- pick the best choice and commit to it
- Collapse multi-step interactions into a single action where possible
- Use progressive disclosure: show simple first, reveal complexity only on request
- Keep rule count proportional to frequency of use: common actions need few rules

**Product applications:**

| Context | Application | Example |
|---------|-------------|---------|
| **Smart defaults** | Eliminate configuration | Camera app opens in photo mode, not settings |
| **Single action** | One tap replaces multi-step flow | Double-tap to like instead of menu + select reaction |
| **Anticipatory design** | Predict and pre-fill | Shipping form fills city and state from ZIP code |

**Ethical boundary:** A "smart default" must serve the user, not the business -- never pre-check marketing opt-ins, paid add-ons, or data-sharing as the default choice.

## Common Mistakes

| Mistake | Why It Fails | Fix |
|---------|-------------|------|
| **No feedback on action** | Users cannot tell if their tap registered | Add immediate visual state change to every interactive element |
| **Overdesigning simple moments** | Complex animations slow frequent actions | Reserve rich animation for infrequent, high-impact moments |
| **Ignoring edge cases** | Interaction breaks at zero, max, or double-tap | Map every state: empty, loading, partial, full, error, disabled |
| **Invisible triggers** | Users cannot discover functionality | Pair gesture triggers with a visible alternative |
| **Mode errors** | Same action gives different results based on hidden state | Make current mode visible; minimize modes |
| **Ignoring long loops** | Interaction feels identical on day 1 and day 100 | Use progressive reduction for returning users |
| **Feedback overload** | Every action triggers a toast, sound, or animation | Use the smallest feedback that communicates |
| **Fake progress indicators** | Users feel deceived when they discover the bar is fake | Use honest, deterministic progress; indeterminate spinner when unknown |

## Quick Diagnostic

Audit any microinteraction:

| Question | If No | Action |
|----------|-------|--------|
| Is there a clear, discoverable trigger? | Users cannot initiate the interaction | Add a visible control or affordance |
| Does the trigger show its current state? | Users cannot tell if it is on, off, or loading | Add distinct visual states for every trigger state |
| Are the rules simple and predictable? | Users are confused by what happened | Simplify rules; match platform conventions |
| Is there immediate feedback? | Users question whether their action worked | Add visual response within 100ms |
| Does feedback match the event's significance? | Small actions feel dramatic, or big results feel trivial | Scale feedback to event importance |
| Does the interaction evolve over time? | Power users still see beginner hints | Add progressive reduction through long loops |
| Is the interaction free of unnecessary modes? | Users perform the wrong action in the wrong mode | Remove modes or make the current mode highly visible |
| Could a first-time user figure it out without help? | Interaction needs explanation | Simplify or add a one-time hint via long loop |

## Loading States That Feel Fast Checklist

Every asynchronous view, route transition, modal fetch, or multi-step flow must satisfy all 6 rules:

1. **Show instantly:** Initialize `loading` synchronously when work starts (zero 1-frame empty/`"--"` flash) and show the app shell immediately on route/auth checks.
2. **Use skeletons:** Mirror cards, charts, lists, and scanners with dedicated layout skeletons (`Skeleton`) rather than generic full-screen spinners.
3. **Show progress:** Use determinate or stepped progress bars (`Step X of Y`, `%` completion) on multi-step flows (OAuth, profile setup, device pairing) and subtle top progress bars for background refreshes.
4. **Stable layout (Zero CLS):** Match skeleton heights/containers to final loaded components (e.g., include chart/waveform placeholder heights so content never jumps).
5. **Say what's happening:** Label `role="status"` indicators with specific context (`"Acquiring GNSS Ephemeris…"`, `"Verifying operator session"`), never bare `"Loading…"`.
6. **Plan for failure:** Surface partial/full request rejections cleanly via an accessible `role="alert"` message (`ErrorMessage`) with an interactive **Retry** button and disabled busy feedback (`"Retrying..."`).

## 20 Principles of UX and Animation Checklist

Audit every interactive surface, motion transition, and form workflow against all 20 principles (1–12: Motion Craft, 13–20: UX Ergonomics):

### Motion & Animation Craft (1–12)
1. **Squash & stretch:** Apply subtle tactile press compression (`active:translate-y-px` / restrained scale) on interactive buttons and gauges without distorting text legibility.
2. **Anticipation wind-up:** Give multi-stage or high-impact transitions (SOS/fall alerts, modal opens) a brief preparatory cue or pre-state before peak action.
3. **Staging the focus:** Dim, blur (`backdrop-blur`), or de-emphasize background layers during modals, guided tours, and critical alerts so attention locks onto one focal point.
4. **Pose to pose:** Author clean, deterministic start and end keyframes (`opacity`, `transform`) instead of uncoordinated intermediate state jumps.
5. **Follow through:** Pair entrances and numeric telemetry ticks with gentle deceleration settle (`scale(1.01)` -> `scale(1)`) so motion lands organically.
6. **Slow in & slow out:** Use ease-out / exponential curves (`cubic-bezier(0.16, 1, 0.3, 1)`) for UI entrances and symmetric ease (`cubic-bezier(0.45, 0, 0.55, 1)`) for ambient loops — avoid harsh linear snaps except continuous progress bars.
7. **Moving in arcs:** Translate drawers, badges, and directional indicators along combined XY or curved trajectories rather than robotic axis-only teleports where natural.
8. **Secondary action:** Support primary actions with quiet companion cues (icon shift on hover, subtle ring focus, live dot pulse) that never steal focus from the main action.
9. **Snappy timing:** Keep hover/press feedback at `90ms–150ms` and card/modal entrances at `180ms–280ms`; honor `prefers-reduced-motion: reduce` everywhere.
10. **Exaggerated feedback:** Scale feedback intensity to stakes — calm confirmations for settings saves, unmistakable visual/audio/countdown urgency for SOS and Fall Alerts.
11. **Solid drawing in 3D:** Preserve real lighting, depth hierarchy, perspective (`1200px`), and crisp border contrast on tilted or elevated cards without cheap clutter.
12. **Overall appeal:** Maintain cohesive typography, uniform corner radii, perceptual OKLCH tokens, and craft details that feel intentional rather than templated.

### UX & Interaction Ergonomics (13–20)
13. **Fitts's law:** Size primary and emergency controls generously and place key actions near natural thumb or cursor resting zones.
14. **Bigger hit areas:** Pad small icon buttons (close `×`, clear input, pagination dots, collapse toggles) to at least `36×36px–44×44px` hit targets even when the glyph is `14px–16px`.
15. **Hick's law:** Limit visible primary choices per decision step; tuck secondary filters or power tools behind clean toggles or progressive disclosure.
16. **Miller's law:** Chunk dashboards, forms, and lists into scannable groups of `3–5` items.
17. **Doherty threshold:** Respond to every tap, search, or route change under `400ms` (or show an instant skeleton/status state immediately).
18. **Postel's law:** Be liberal in what inputs the UI accepts (auto-trim leading/trailing whitespace, tolerate flexible formatting/casing in emails, phones, device IDs, and searches) and strict/consistent in what it submits.
19. **Jakob's law:** Follow familiar platform conventions (`Esc` closes modals, `⌘K`/`/` opens search, standard login/profile/tab affordances).
20. **Frequency of use:** Keep daily/critical actions (Live Status, SOS/Alerts, Quick Search, Navigation) one click away at top hierarchy, while rare maintenance actions stay nested in Settings.

## Further Reading

This skill is based on Dan Saffer's definitive guide to designing with details:

- [*"Microinteractions: Designing with Details"*](https://www.amazon.com/Microinteractions-Full-Color-Designing-Details/dp/1491945923?tag=wondelai00-20) by Dan Saffer

## About the Author

**Dan Saffer** is a designer and design leader who has led teams at Twitter, Jawbone, and Smart Design. His book *Microinteractions* codified the framework design teams worldwide use to audit, design, and improve the small details that make products feel polished and alive. He also wrote *Designing for Interaction* and *Designing Gestural Interfaces*.
