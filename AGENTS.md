# Notter — Notion-like note-taking application

## Development Commands
- **Check TypeScript types:** `npx tsc --noEmit`
- **Linter checks:** `npm run lint`
- **Find unused code/dependencies:** `npm run knip`
- **Prisma generate:** `npx prisma generate`
- **Prisma push:** `PRISMA_SCHEMA_ENGINE_BINARY="/run/current-system/sw/bin/schema-engine" npx prisma db push`
- **Start dev server (Turbopack):** `npm run dev` (or `npm run dev:https` for HTTPS, `npm run dev:webpack` for Webpack)
- **Use a local profile API:** Set `NEXT_PUBLIC_QUALSU_API=http://localhost:8000` in `.env.development.local` while NotterBackend is running locally.
- **Build production app:** `npm run build`
- **Start production server:** `npm run start`
- **Build desktop application (pake-cli):**
  - Windows (MSI): `npm run pake:windows`
  - Linux (DEB, AppImage, RPM): `npm run pake:linux`
  - macOS (DMG): `npm run pake:macos`
  - All platforms: `npm run pake:all`
- **Rules for AI Assistant:**
  - **CRITICAL:** Do NOT run `npm run dev` or `npm run build`! Only verify code using `npx tsc --noEmit` and `npm run lint`.

## Project Structure
- `public/` — Static assets organized by domain (`ai-icons/`, `badges/`, `bg/`, `defaults/`, `fonts/`, `icons/`, `images/`, `landing/`, `logos/`).
- `prisma/` — Database schema (`schema.prisma`) defining `Document` (`Documents`), `NoteAuditLog` (`NoteAuditLogs`), and preserved `notter-todo` models (`Board`, `List`, `Card`, `AuditLog`) for shared MariaDB database.
- `src/actions/` — Server Actions following the `notter-todo` safe-action pattern (`index.ts`, `schema.ts`, `types.ts` via `createSafeAction`):
  - `create-document/`, `update-document/`, `archive-document/`, `restore-document/`, `delete-document/`, `reorder-documents/`, `move-document/`, `remove-icon/`, `remove-cover/`, `increment-views/`, `set-archive-retention/`, `clean-expired-trash/`.
- `src/api/` — Backend REST API clients (`client.ts`, `user.ts`, `org.ts`, `s3.ts`, `admin.ts`, `files.ts`, `document-limit.ts`). User `archived_settings` are stored directly on the NotterAPI backend.
- `src/app/` — Next.js 15 App Router:
  - `(landing)/` — Welcome and landing page.
  - `(main)/` — Primary application workspace (dashboard, document editor/viewer).
  - `(profile)/` — Profile, user, and organization settings.
  - `(public)/` — Publicly shared document views (accessible without auth).
  - `api/documents/` — Route handlers for sidebar tree, trash, search, document limits, stats, archive settings, short URLs, document by ID, and note logs (`/api/documents/[documentId]/logs`).
  - `api/audit-logs/` — Route handlers for workspace audit logs and CSV export (`/api/audit-logs`, `/api/audit-logs/export`).
  - `api/image/route.ts` — S3 image proxy route handler (`/api/image`).
  - `api/ai/` — AI generation (`/api/ai/generate`) for user-configured providers. Lorem Ipsum is available only on the dev host and loopback hosts.
  - `api/backgrounds/route.ts` — Cover collection listing route handler (`/api/backgrounds`).
- `src/components/` — Shared React components, Activity components (`activity/`), Modals (`AuditModal`, etc.), Providers (`query-provider.tsx`, `clerk-theme-provider.tsx`), and hooks.
- `src/config/` — Centralized configuration:
  - `const/` — Constants (`editor.const.ts`, `limits.const.ts`, `banner-images.const.ts`, `components.const.ts`, `app.const.ts`, `api.const.ts`, `activity.const.ts`).
  - `types/` — TypeScript domain types (`editor.types.ts`, `limits.types.ts`, `ai.types.ts`, `components.types.ts`, `api.types.ts`, `main.types.ts`, `profile.types.ts`, `public.types.ts`, `landing.types.ts`, `actions.types.ts`, `activity.types.ts`, `stores.types.ts`).
  - `routing/` — Navigation paths (`pages.route.ts`, `api.route.ts`, `image.route.ts`, `links.route.ts`).
- `src/hooks/` — Application hooks (`use-action.ts`, `use-mobile.ts`, `use-account-profile.ts`, etc.).
- `src/lib/` — Utilities (`db.ts` with MariaDB driver adapter, `create-safe-action.ts`, `audit-log.ts`, `generate-log.ts`, `audit-log-csv.ts`, `fetcher.ts`, `gen-id.ts`, `document-tree.ts`, `document-id.ts`, `image-url.ts`, `plan-limits.ts`).

## Tech Stack & Core Features
- **Authentication:** Clerk (`@clerk/nextjs`) with multi-session support and middleware session synchronization. The root `RequestProvider` supplies Clerk bearer tokens to browser API clients across routes. User and organization data synchronization runs in the workspace layout.
- **Database & ORM:** Prisma ORM with MariaDB via `@prisma/adapter-mariadb` driver adapter (connection pool limit 15, protocol compression enabled). Database is shared with `notter-todo` on `casaos` (`mysql`), maintaining PascalCase tables (`Documents`, `NoteAuditLogs`, `Board`, `List`, `Card`, `AuditLog`) with composite indexes for user document filters. User archive settings are managed on the primary NotterAPI backend (`users` collection).
- **Date Handling & Localization:** `date-fns` for Russian locale formatting and interval queries.
- **Data Fetching & Mutations:**
  - Client reads use TanStack Query (`@tanstack/react-query`) fetching from internal Next.js REST API routes (`/api/documents/*`, `/api/audit-logs/*`).
  - Client mutations use Server Actions (`src/actions/*`) wrapped with `useAction` hook (`use-action.ts`).
- **Styling:** Tailwind CSS v4 with `@tailwindcss/postcss`.
- **Editor:** Tiptap (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-code-block-lowlight`, `lowlight`, custom extensions for code blocks with language headers and copy button, resizable images, video, audio, AI text generation, color/highlight pickers, S3 media uploads) for all production documents and editor sandbox.
- **Desktop Packaging:** Pake-cli integration for packaging web app into lightweight desktop builds.

## Coding Guidelines
- **TypeScript:** Strict type checks (`npx tsc --noEmit`), avoid using `any`.
- **Centralized Config & Types:** All constants must reside in `@/config/const/` and all types in `@/config/types/`. Always import constants and types directly from `@/config/...`. Never create or keep proxy/alias re-export files or duplicate declarations in component directories.
- **Server Actions Pattern:** Structure all mutations under `src/actions/<action-name>/` with `schema.ts`, `types.ts`, and `index.ts`. Always validate input via Zod and wrap handlers with `createSafeAction`.
- **Database Access:** Access MariaDB exclusively through `db` (`@/lib/db`) using Prisma Client. Never execute raw unvalidated SQL.
- **Imports:** Use absolute path aliases like `@/components/...`, `@/config/...`, `@/actions/...`, `@/lib/...`.
- **Components:** Maintain modular architecture; separate layout structure, presentation, and logic.

## Auto-Update Rule (English Only)
> [!IMPORTANT]
> When modifying the project (adding packages, modifying scripts in `package.json`, updating Prisma schema in `prisma/schema.prisma`, changing folder structures, or adjusting authentication/APIs), the AI assistant **MUST** update this `CLAUDE.md` file to reflect these changes.
> **Language:** This file must ALWAYS be maintained in English.
> **Line Limit:** The file must remain concise and strictly **under 200 lines** to preserve context window capacity.

## Notter interface design

Keep the existing Notter palette, typography, layout, and shared Tailwind and Radix components. Treat routine design changes as small refinements to the current interface.

- Use neutral surfaces, spacing, and soft shadows to define cards, dialogs, and menus. Reserve borders for functional separators, field boundaries, and visible keyboard focus.
- Use a quiet, solid neutral background for the active note in both themes. Use tinted backgrounds to show drag sources and drop targets, with the existing semantic colors for actions such as archiving.
- Keep menus compact. Use a short heading, a clear primary action, and secondary actions grouped by purpose. Keep copy that explains access, permissions, limits, or consequences. Remove captions and badges that repeat nearby text.
- In the publication menu, use a globe icon and the “Публичный доступ” heading for drafts. Keep the public link and its actions together after publication.
- Reuse `PlanNotice` for subscription banners. Use a small amber Gem icon, a short title, a brief explanation, and the “Посмотреть тарифы” link. Adapt to the component's own width. In narrow sidebars, place the description and link below the heading with room to wrap.
- Keep yellow and cyan as subtle accents. Reuse `page-glow` for the diffuse background on profile and 404 pages. Keep the glow behind the content with soft edges and low opacity.
- Use `text-link` for inline links. The link fades slightly on hover, with a smooth transition when reduced motion is disabled. Keep visible keyboard focus.
- Apply `custom-scrollbar` to the element that actually scrolls, including nested dialogs and text areas. Keep the scrollbar thin with a transparent track.
- Check changed surfaces in light and dark themes and at the narrowest supported width. Preserve readable wrapping, access labels, and feedback for keyboard focus, loading, and disabled states.
