# Copilot Instructions

- Keep `client/` and `server/` as independent applications with separate package manifests and lockfiles.
- Do not add npm workspaces or root application dependencies.
- Keep client and server imports isolated within their own app folders.
- Put React application composition in `client/src/app/`.
- Keep feature code inside `client/src/features/<feature>/`.
- Keep pure typing logic in `client/src/engine/` and do not add React dependencies there.
- Keep metric formulas in the client for live display and calculate authoritative scores on the server.
- Keep server request handling in controllers and business logic in services.
- Keep access tokens in client memory; never persist access tokens in localStorage.
- Store only refresh-token hashes server-side and protect cookie-based auth routes with CSRF validation.
- Add modules only when they have implementation; do not create empty placeholder directories.
- Use clear, consistent, kebab-case file names for modules.
- Run client and server validation, builds, and tests independently.
