# Notter

Notter is a Notion-like note-taking app with nested documents, a rich-text editor, public sharing, trash, audit logs, and profile and organization settings. It uses Next.js 15 (App Router), React, TypeScript, Tailwind CSS v4, Radix UI, Tiptap, Clerk with Russian UI localization (`@clerk/localizations`), TanStack Query, and Prisma with MariaDB. Media is stored in S3, and desktop builds use Pake.

## Development

- **Never run the development server or production build** (`npm run dev`, its variants, or `npm run build`).
- Verify code changes only with `npx tsc --noEmit` and `npm run lint`.
- Generate Prisma Client with `npx prisma generate`. Push schema changes with `PRISMA_SCHEMA_ENGINE_BINARY="/run/current-system/sw/bin/schema-engine" npx prisma db push`.
- For a local NotterAPI instance, set `NEXT_PUBLIC_QUALSU_API=http://localhost:8000` in `.env.development.local`.

## Architecture and coding rules

- `src/app/` contains landing, workspace, profile, and public routes, plus internal API handlers.
- `src/components/`, `src/hooks/`, and `src/lib/` contain shared UI, hooks, and utilities. Keep layout, presentation, and logic modular.
- Use strict TypeScript and avoid `any`. Use absolute `@/...` imports.
- Store all constants in `src/config/const/`, types in `src/config/types/`, and routes in `src/config/routing/`. Import them directly and avoid duplicate declarations and proxy re-exports.
- Cover gallery collections are configured in `src/config/const/banner-images.const.ts` and served from `public/bg/`. Keep previously selected cover URLs available when retiring a collection from the gallery.
- Use TanStack Query with internal REST routes for client reads. Implement mutations as Server Actions in `src/actions/<action-name>/{index,schema,types}.ts`, validate inputs with Zod, wrap handlers in `createSafeAction`, and call them through `useAction`.
- Access MariaDB exclusively through Prisma via `@/lib/db`. Never execute raw unvalidated SQL. Preserve PascalCase table names and the existing notter-todo models because the database is shared.
- Use `src/api/` for NotterAPI clients. Preserve Clerk multi-session synchronization and bearer token handling through `RequestProvider`. User archive settings belong to NotterAPI.
- Preserve Tiptap extensions and existing document compatibility. AI generation uses user-configured providers. Lorem Ipsum is restricted to dev.notter.su and loopback hosts.
- Use `date-fns` with the Russian locale for date formatting.

## UI guidelines

- Preserve Notter's palette, typography, layout, and shared Tailwind/Radix components. Keep routine visual changes incremental.
- Use neutral surfaces, spacing, and soft shadows. Reserve borders for separators, fields, and keyboard focus.
- Use solid neutral backgrounds for active notes and subtle tints for drag-and-drop states. Preserve semantic action colors.
- Keep menus compact, with a clear primary action, grouped secondary actions, and essential access, limit, or consequence information.
- Use a globe icon and "Публичный доступ" for unpublished notes. Group the public link and its actions after publication.
- Reuse `PlanNotice` for subscription banners, with an amber Gem icon and "Посмотреть тарифы" link. Allow wrapping in narrow sidebars.
- Use yellow and cyan sparingly. Reuse `page-glow` on profile and 404 pages, `text-link` for inline links, and `custom-scrollbar` on the actual scroll container.
- Preserve visible keyboard focus, reduced-motion support, readable wrapping, and loading and disabled states. Check light and dark themes and narrow layouts.

## Maintenance

Keep this file in English and under 200 lines. Update it when dependencies, scripts, database schema, folder structure, authentication, or APIs change. `CLAUDE.md` imports this file.
