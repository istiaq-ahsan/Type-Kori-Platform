# Typing Platform PRD

Istiaq Ahsan Romi · 30 December 2026 · Draft v1

Related: [state-machine](state-machine.md) · [design-tokens](design-tokens.md) · [stack](stack.md) · [database-schema](database-schema.md) · [development-plan](development-plan.md)

## 1. Overview
An all-in-one typing website with two faces: a minimal practice page and a games area. Both share one typing engine and one growth profile.

**Core loop:** type → see weak spots → drill them → beat your own ghost.

## 2. Problem
Plain speed tests become boring and give little guidance on what to practise next. Typing games are fun but usually keep progress separate from practice.

## 3. Goals and non-goals
Goals:
- Start typing without an account.
- Show improvement and weak spots.
- Practice and games feed the same profile.
- Compete with friends and on leaderboards.

Non-goals (this version): native mobile apps, paid plans, ads, chat or social feed. Typing features assume a physical keyboard.

## 4. Target users
| User | Need |
| --- | --- |
| Bored speed typist | Variety, goals, a reason to return |
| CSE student / developer | Practice with real code and symbols |
| Casual player | Quick games without setup |
| Beginner (open question) | Lessons and gentle difficulty |

## 5. Principles
1. Typing starts instantly.
2. Practice stays calm; effects belong in games.
3. Every session produces something useful.
4. Input never waits on the network.

## 6. Site map
| Route | Page | Login |
| --- | --- | --- |
| `/` | Practice | No |
| `/games` | Games hub | No |
| `/games/:slug` | Single game | No |
| `/race/:code` | Private race | Guest allowed |
| `/stats` | Dashboard | Yes |
| `/leaderboard` | Rankings | No to view, yes to appear |
| `/u/:username` | Public profile | No |
| `/settings` | Settings | Partly |

## 7. Practice page
| ID | Requirement |
| --- | --- |
| P1 | Time (15/30/60/120 s) and word (10/25/50/100) modes |
| P2 | Content: words, quotes, code, story, Bangla |
| P3 | Live WPM, accuracy, per-character errors |
| P4 | Menus fade while typing |
| P5 | One-shortcut restart |
| P6 | Ghost cursor of best run for the same mode, length and content |

Ghost replay follows character position over elapsed time, starts on the
first keypress, and can be disabled without affecting typing performance.
| P7 | Result: WPM, raw WPM, accuracy, consistency, change from best, weak keys and pairs |
| P8 | One-click drill from weak keys |

Done when a guest can finish a test and keypresses show with no noticeable delay. Bangla conjuncts and layouts (Avro, Bijoy) need separate design and testing.

## 8. Games (working titles)
| Game | Play | Ends when |
| --- | --- | --- |
| Type Race | Typing speed moves your car against bots, ghost or friends | Someone finishes |
| Word Shooter | Type words to destroy enemies | Lives run out |
| Boss Fight | Correct words damage the boss, mistakes damage you | A health bar empties |
| Survival | Words pile up and speed up | Screen is full |

All games: shared engine, weak-key word mix, adaptive difficulty, sound and reduced-effects toggles, summary with drill link. Pause except in live races.

Solo Type Race uses word mode only. Verified unpaused races update KeyStat
but do not update personal bests or practice trends. Paused and guest races
update no analytics.

## 9. Growth tracking
| Metric | Definition |
| --- | --- |
| WPM | (correct characters / 5) / minutes |
| Raw WPM | (all typed characters / 5) / minutes |
| Accuracy | correct keystrokes / all keystrokes × 100 |
| Consistency | 100 − variation in per-second WPM, floored at 0 |

"Variation" means the coefficient of variation (standard deviation / mean × 100).

Dashboard: keyboard heatmap, 7/30/90-day trends, history, shareable weekly report card.

**Weak-key score (starting proposal):** for each key and pair:

    score = 0.6 × errorRate + 0.4 × delayPenalty
    errorRate    = errors / attempts
    delayPenalty = clamp((keyAvgDelay − userAvgDelay) / userAvgDelay, 0, 1)

Ignore tokens with under 20 attempts.

## 10. Motivation and competition
- Daily challenge: same text for all, one ranked attempt, unlimited practice.
- Streak: one completed session per day in the user's time zone.
- XP rewards time and accuracy; levels and badges.
- Daily, weekly, all-time leaderboards by mode.
- Live race: room link, 2–5 players, countdown, progress, rematch.

## 11. Accounts and settings
Email and Google sign-in. Guest results stay in the browser and can be imported at sign-up, but never enter leaderboards. Settings: theme, font size, cursor, sound, layout, visibility. Account deletion removes user data.

Password accounts and Google accounts are separate identities. Google sign-in
requires a verified Google email and never automatically links to an existing
password account.

Typing-session scoring is authoritative on the server. Session tokens are
one-time and expire after idle time; guest results remain unverified when
imported.

The dashboard includes verified-session trends, a keyboard heatmap, history,
and weak-key drills. Imported guest results appear in history as unverified
and do not affect trends or KeyStat data.

## 12. Quality requirements
- Keypress to screen under 16 ms (target); games aim for 60 fps.
- Server recalculates scores, checks timing, rejects suspicious input, rate-limits. This reduces cheating, not eliminates it.
- Typing captured only inside test/game areas. Raw keystrokes discarded after scoring, except ghost replay timings.
- Failed saves are kept locally and retried.
- Keyboard navigation, readable contrast, reduced motion.

## 13. Success measures (proposed)
| Measure | Target |
| --- | --- |
| Visitors finishing a first test | 60% |
| 7-day return | 20% |
| Sessions per active user per week | 5 |
| Active users trying a drill or game | 40% |

## 14. Risks
| Risk | Response |
| --- | --- |
| Large scope for one developer | Follow the build order |
| Games take longer | Shared engine, one game at a time |
| Cheating | Server checks, score removal |
| Little content | Word lists, openly licensed quotes and code |

## 15. Open questions
- Product name?
- Lesson track for beginners?
- Which Bangla layout first?
- Solo or team, and any deadline?
