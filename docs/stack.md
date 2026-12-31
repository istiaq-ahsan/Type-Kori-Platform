# Tech Stack

JavaScript and JSX only. Use current stable versions and commit the lockfile.

The client and server are independent applications. Each owns its package
manifest, lockfile, dependencies, environment template, ESLint configuration,
and README.

| Layer | Choice |
| --- | --- |
| Frontend | React, Vite, React Router |
| Styling and motion | Tailwind CSS, Framer Motion |
| State | Zustand |
| Charts | Recharts |
| Games | HTML Canvas |
| Backend | Node.js, Express |
| Realtime | Socket.IO |
| Database | PostgreSQL, Prisma |
| Auth | Custom JWT access tokens, hashed refresh tokens, Google ID-token verification |
| Validation | Zod |
| Testing | Vitest, Supertest, Playwright |
| Hosting | Vercel (client), Render or Railway (server), Supabase or Neon (database) |

## Folder structure
```
typing-platform/
  docs/
  client/
    src/
      app/              router and providers
      features/         practice, games, race, stats, auth
      components/       shared UI only
      engine/           pure JavaScript, no React
      lib/
      store/
      styles/
  server/
    prisma/
    src/
      app.js            Express setup
      server.js         server startup
      config/           environment loading and validation
      modules/
        health/
          health.routes.js
          health.controller.js
          health.service.js
          health.validation.js
      middleware/
      sockets/
      lib/
```

Authentication uses 15-minute JWT access tokens held in client memory and
random refresh tokens in `httpOnly` cookies. Only refresh-token hashes are
stored in PostgreSQL. Refresh is coordinated across browser tabs.

## Architecture rules
- Client and server must not import files from each other or from outside their
  own application folder.
- The browser handles all typing input; results are sent when a session ends.
- The client keeps a copy of metric formulas for live display.
- The server recalculates every score and owns authoritative score calculation.
- Controllers handle request and response only; business logic belongs in services.
- Do not create empty placeholder folders. Add folders when implementation needs
  them.
- Race progress is sent a few times per second, not on every key.
- Redis is not needed with a single server instance.

## API
| Endpoint | Purpose |
| --- | --- |
| POST /api/sessions/start | Issue text and signed session token |
| POST /api/sessions/finish | Submit keystrokes, get score |
| POST /api/sessions/import | Import guest results as unverified |
| GET /api/me/stats | Signed-in user trends and paginated history |
| GET /api/me/weak-keys | Signed-in weak keys and pairs |
| GET /api/me/drill | Server-generated weak-key drill text |
| GET /api/me/personal-best | Signed-in personal-best replay |
| GET /api/me/stats | Trends and history |
| GET /api/me/weak-keys | Heatmap and drills |
| GET /api/leaderboard | Rankings |
| GET /api/daily | Daily challenge |
| GET /api/users/:username | Public profile |
| POST /api/races | Create room |

Socket events: `race:join`, `race:countdown`, `race:progress`, `race:finish`, `race:result`.

## Environment variables (server)
```
DATABASE_URL=
JWT_SECRET=
GOOGLE_CLIENT_ID=
CLIENT_ORIGIN=
```
Client: `VITE_API_URL=`. Never commit `.env`.
