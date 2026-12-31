# Development Plan

Finish and test each phase before starting the next. Add dates once you know your weekly hours.

## Phase 1: Foundation
- [ ] Vite client, Express server, shared folder, lint
- [ ] Design tokens and theme switching
- [ ] Typing engine with unit tests for every metric
**Done when:** the engine gives correct results in tests.

## Phase 2: Practice page
- [ ] Time and word modes, live stats, restart
- [ ] Result screen
**Done when:** a guest can complete a test end to end.

## Phase 3: Accounts and saving
- [ ] Prisma schema and migrations, Better Auth
- [ ] Session start and finish with server scoring
- [ ] Guest import
**Done when:** results persist across devices.

## Phase 4: Growth
- [ ] KeyStat updates, heatmap, trends
- [ ] Weak-key drills
**Done when:** a drill clearly targets the user's weak keys.

## Phase 5: Ghost and Type Race
- [ ] Replay recording and ghost cursor
- [ ] Type Race against bots and ghost

## Phase 6: Live races
- [ ] Rooms, countdown, progress, results, reconnect
**Done when:** 5 browsers can race without state mismatch.

## Phase 7: Motivation
- [ ] Daily challenge, streaks, XP, badges
- [ ] Leaderboards, profiles, weekly report card

## Phase 8: More games
- [ ] Word Shooter
- [ ] Boss Fight
- [ ] Survival

## Phase 9: Content and release
- [ ] Quotes, code, story, Bangla
- [ ] Extra themes, accessibility and performance pass
- [ ] Rate limits, backups, deploy

## Git workflow
One branch per feature, small commits, merge to `main` only when the app runs.
