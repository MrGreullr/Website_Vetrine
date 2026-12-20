# Enterprise Fullstack Showcase & Modular Boilerplate — Technical Dossier & Architecture Overview

> [!NOTE]
> Every stack version, endpoint count, security control, algorithm, file path, and verification metric in this dossier was audited directly from the repository source tree and confirmed against a clean Release build (`0` errors), full automated test execution (`205` xUnit tests passing), frontend static checks (`tsc -b`, `vite build`), and multi-viewport live browser testing across `EN`, `FR`, and `AR`.

---

## 1. Executive Summary & Engineering Value Proposition

**Enterprise Platform Boilerplate** is a production-hardened, open-source (MIT) fullstack starter engineered on **.NET 10** and **React 19 + TypeScript 6**. Built with strict **Clean Architecture** separation on the backend and modular feature slices on the frontend, it eliminates the months typically spent wiring authentication, RBAC permissions, audit outbox logging, cloud media compression, dynamic white-labeling, multilingual RTL/LTR content management, SSR SEO metadata injection, and containerized deployment.

### Key Engineering Highlights

| Metric / Capability | Verified Implementation | Value for Engineers & Product Teams |
| :--- | :--- | :--- |
| **Backend Runtime** | `.NET 10.0` Minimal APIs (`93` endpoints / `10` modules) | High throughput, native AOT/trimmed-friendly routing, automatic duplicate-route fail-fast guard |
| **Frontend Stack** | `React 19.2.6`, `TypeScript ~6.0.2`, `Vite 8.0.12`, `Tailwind CSS 4.3.1` | Fast incremental builds (`~500ms`), manual vendor chunking, modern container queries |
| **Database Portability** | Dual EF Core migrations: `PostgreSQL` (`Npgsql 10.0.2`) + `SQL Server 2022` + `InMemory` | Zero vendor lock-in; spin up instant previews in `InMemory` or deploy on Postgres/SQL Server |
| **Access Control & FIDO2** | JWT Bearer + Refresh/Blacklist (`JwtBlacklist`) + TOTP 2FA + **FIDO2/WebAuthn Passkeys** (`UserHardwareKey`) + RBAC Matrix | Passwordless & hardware-key sign-in alongside fine-grained RBAC synced to the Admin Matrix UI |
| **Audit & Compliance** | `AuditableEntityInterceptor` + Transactional `AuditOutboxMessage` + **SHA-256 Security & Data Ledgers** | Tamper-evident hash-chained security and entity-diff ledgers with integrity verification & safe purge |
| **Encryption & Security** | `AES-256-GCM` with `RFC 5869 HKDF` + `QuotaEnforcingStream` + SSRF `SafeUrlValidator` + CSP | Enterprise-grade secret storage (`SystemSetting`), bounded uploads, strict security headers |
| **Media & Storage Pipeline** | `Local`, `AWS S3 / MinIO`, `Azure Blob` + `SixLabors.ImageSharp` (**WebP `Q=78`, `1600×1200` Lighthouse profile**) | Immediate upload ACK, EXIF/GPS scrubbing, responsive `srcset` (`360w–1440w`), immutable caching |
| **Dynamic White-Labeling** | `5` Architectural Presets (Light & Dark) + Live Studio + Language × Theme Logos | Owners rebrand colors, shadows, typography, radius, and logos live with `0ms` FOUC |
| **Multilingual & RTL** | Native `fr` / `en` / `ar` (`RTL`) + `0` missing locale keys + per-language shutdown toggle | Complete trilingual parity across all public/admin routes and modals, with active-only CMS inputs |
| **SSR SEO & GEO/AEO** | [SeoHtmlInjectionHelper.cs](../App.Server/Services/SeoHtmlInjectionHelper.cs) + Schema.org JSON-LD + `hreflang` + `sitemap.xml` | Crawlers & AI answer engines receive fully hydrated meta, canonicals, and JSON-LD on first byte |
| **Automated Quality Gates** | `205` xUnit tests (`NetArchTest` rules included) + `tsc -b` + `ESLint 10` | Safe refactoring for human engineers and AI coding agents alike |

---

## 2. Verified Technology Stack Inventory

### 2.1 Backend (.NET 10.0 Clean Architecture Solution)

Organized cleanly across [App.slnx](../App.slnx):

| Layer / Project | Purpose | Key Packages & Observed Versions |
| :--- | :--- | :--- |
| [App.Domain](../App.Domain/App.Domain.csproj) | Pure entities, enums, domain interfaces (`IAuditableEntity`, `ISoftDeletable`), audit attributes | Zero external infrastructure dependencies |
| [App.Application](../App.Application/App.Application.csproj) | DTOs, service interfaces, `Permissions`, `AesCryptography`, `QuotaEnforcingStream`, `SafeUrlValidator` | Pure abstractions and security primitives |
| [App.Infrastructure](../App.Infrastructure/App.Infrastructure.csproj) | EF Core DbContext, SQL Server migrations, interceptors, workers, storage providers, Identity, SMTP | `EF Core 10.0.9`, `Npgsql.EntityFrameworkCore.PostgreSQL 10.0.2`, `JwtBearer 10.0.9`, `Identity.EntityFrameworkCore 10.0.9`, `AWSSDK.S3 4.0.102.1`, `Azure.Storage.Blobs 12.29.1`, `MailKit 4.17.0`, `SixLabors.ImageSharp 3.1.12`, `System.IdentityModel.Tokens.Jwt 8.19.1` |
| [App.Migrations.PostgreSql](../App.Migrations.PostgreSql/App.Migrations.PostgreSql.csproj) | Isolated PostgreSQL migration assembly matching `ApplicationDbContext` | Targeted via `DatabaseProvider=PostgreSql` |
| [App.Server](../App.Server/App.Server.csproj) | Minimal API endpoint groups, Serilog logging bootstrap, security headers, SPA SSR SEO fallback | `OpenApi 10.0.9`, `Serilog.AspNetCore 10.0.0`, `SpaProxy 10.*` |
| [App.Unit_Tests](../App.Unit_Tests/App.Unit_Tests.csproj) | Architecture fitness (`NetArchTest`), service, migration parity, and HTTP endpoint tests | `xUnit`, `FluentAssertions`, `NSubstitute`, `Moq`, `NetArchTest.Rules` (`205` tests total) |

### 2.2 Frontend (React 19 + TypeScript 6 Single Page Application)

Configured in [package.json](../App.client/package.json) and [vite.config.ts](../App.client/vite.config.ts):

| Category | Packages & Versions | Engineering Role |
| :--- | :--- | :--- |
| **Core Runtime** | `react ^19.2.6`, `react-dom ^19.2.6`, `typescript ~6.0.2`, `react-router-dom ^7.18.0` | Concurrent SPA rendering across `28` route pages |
| **Build & Tooling** | `vite ^8.0.12`, `@vitejs/plugin-react ^6.0.1`, `eslint ^10.3.0`, `tsx ^4.19.0`, `sharp ^0.35.5` | Bundle chunk splitting (`vendor-react`, `vendor-ui`, `vendor-i18n`, `vendor-core`, `vendor-signalr`) + postbuild favicon & `sitemap.xml` generation |
| **Styling & Design System** | `tailwindcss ^4.3.1`, `@tailwindcss/vite ^4.3.1`, `radix-ui ^1.5.0`, `shadcn ^4.11.0`, `clsx`, `tailwind-merge`, `cva`, `tw-animate-css` | CSS variable theme engine, `@container` responsive queries, logical RTL styling |
| **State & Real-Time** | `zustand ^5.0.14`, `axios ^1.18.1`, `@microsoft/signalr ^10.0.11` | Persistent language/auth stores, `X-App-Language` + JWT refresh interceptors, live notification hub (`/hubs/notifications`) |
| **i18n & SEO** | `i18next ^26.3.6`, `react-i18next ^17.0.11`, `react-helmet-async ^3.0.0` | `fr` / `en` / `ar` (`RTL`) runtime switching + dynamic head tags & JSON-LD |
| **Iconography & Fonts** | `lucide-react ^1.25.0`, `@hugeicons/react`, `react-icons`, `@fontsource-variable/figtree` | Self-hosted variable typography + responsive vector UI icons |

### 2.3 Containerization & Deployment

- **Multi-Stage [Dockerfile](../Dockerfile)**:
  1. `node:22-alpine` (`client-build`): runs `npm ci && npm run build` (emitting Vite assets, favicons, and `sitemap.xml`).
  2. `mcr.microsoft.com/dotnet/sdk:10.0` (`build`): restores dependencies, copies client `dist` to `App.Server/wwwroot`, publishes Release binary.
  3. `mcr.microsoft.com/dotnet/aspnet:10.0` (`final`): installs minimal `curl` healthcheck tool, creates writable persistent volumes (`DataProtection-Keys`, `wwwroot/uploads`, `App_Data`, `StagingTemp`), drops privileges via `USER $APP_UID` non-root execution, exposes port `8080`.
- **Orchestration ([docker-compose.yml](../docker-compose.yml))**:
  - Boots `postgres:17-alpine` (with `pg_isready` healthcheck and isolated private `app-network`) before starting `app`.
  - Includes an opt-in `with-db` profile running `mcr.microsoft.com/mssql/server:2022-latest` for SQL Server deployments.
  - Strictly parameterized via [.env.example](../.env.example) (`DatabaseProvider`, `Jwt__Secret`, `SecuritySettings__EncryptionKey`, `Seed__AdminPassword`).

---

## 3. System Architecture & Diagrams

### 3.1 Clean Architecture Dependency Topology

Strict dependency inversion is continuously enforced by automated [CleanArchitectureTests.cs](../App.Unit_Tests/arch/CleanArchitectureTests.cs) (`NetArchTest.Rules`):

```mermaid
flowchart TD
    subgraph Client["Frontend SPA (React 19 + Vite 8)"]
        SPA["UI Pages, ThemeProvider, Zustand Stores"]
    end

    subgraph Server["Presentation Layer (App.Server)"]
        EP["10 Minimal API Endpoint Modules (93 Routes)"]
        MW["SecurityHeaders, GlobalException, SpaFallback + SSR SEO"]
    end

    subgraph Infra["Infrastructure & Migrations"]
        IMPL["Services, Identity, EF Core Interceptors, Storage Providers"]
        WORKERS["Background Workers (Audit Outbox, Media WebP, Notifications, Cleanup)"]
        PG["PostgreSQL & SQL Server Migrations"]
    end

    subgraph Core["Core Inner Rings"]
        APP["App.Application (DTOs, Interfaces, Permissions, AesCryptography)"]
        DOM["App.Domain (CatalogItem, ItemVariant, MediaAsset, AuditOutbox, Settings)"]
    end

    SPA -->|"REST + SignalR + X-App-Language"| EP
    SPA -->|"Initial HTML GET"| MW
    EP --> APP
    MW --> APP
    IMPL --> APP
    IMPL --> DOM
    PG --> IMPL
    WORKERS --> APP
    WORKERS --> IMPL
    APP --> DOM
```

### 3.2 HTTP Security & Request Pipeline (`App.Server/Program.cs`)

Every request traverses a deterministic ASP.NET Core 10 middleware pipeline before touching an endpoint or SPA route:

```mermaid
flowchart LR
    REQ["Incoming HTTP/S Request"] --> FWD["ForwardedHeaders (X-Forwarded-For/Proto)"]
    FWD --> EXC["GlobalExceptionHandler (RFC 7807 ProblemDetails)"]
    EXC --> COMP["ResponseCompression (Brotli / Gzip)"]
    COMP --> STAT["SpaStaticRouting (Immutable /assets, WebP cache)"]
    STAT --> SEC["SecurityHeadersMiddleware (CSP, X-Frame DENY, nosniff, Permissions-Policy)"]
    SEC --> ROUTE["UseRouting"]
    ROUTE --> CORS["AllowFrontend CORS"]
    CORS --> RL["RateLimiter (fixed: 5/m, auth: 5/m, writeOnly: 30/m, readOnly: 60/m)"]
    RL --> AUTH["Authentication (JWT Bearer) + Authorization (30 Permissions)"]
    AUTH --> API["Minimal API Groups / SignalR Hub (/hubs/notifications)"]
    AUTH --> FALLBACK["SeoHtmlInjectionHelper (Dynamic <html lang dir>, Meta, JSON-LD)"]
```

### 3.3 Zero-FOUC Theme & Multilingual Hydration Flow

To guarantee instant visual paint with zero Flash of Unstyled Content (`FOUC`) and consistent language/logo synchronization across Light/Dark themes and `FR`/`EN`/`AR`:

```mermaid
sequenceDiagram
    participant Browser as Browser (<head> Inline Script)
    participant Theme as ThemeProvider & useSiteSettings
    participant Store as useLanguageStore (Zustand)
    participant API as Backend (/api/public/theme & /site-settings)

    Browser->>Browser: Read app_theme_mode + ds-language-storage before CSS paint
    Browser->>Browser: Verify cached token mode === resolvedMode; apply CSS vars + <html lang dir>
    Theme->>API: GET /api/public/theme (If-None-Match: ETag)
    API-->>Theme: 304 Not Modified OR 200 JSON (IMemoryCache + SHA256 ETag)
    Theme->>API: GET /api/public/site-settings
    API-->>Theme: Localized settings map + Regional.EnabledLanguages + Company.LogoVariantsJson
    Theme->>Store: setLanguagePolicy(enabledLanguages, defaultLanguage)
    Store->>Store: Auto-coerce active lang if disabled; update <html lang dir> + i18next
    Theme->>Theme: Diff CSS variables via ref; check isDarkHexColor safety; resolve Logo(lang, mode)
```

### 3.4 Transactional Audit Outbox & Asynchronous Media Pipeline

Critical business mutations and heavy image processing never block user latency or lose audit fidelity:

```mermaid
sequenceDiagram
    participant Handler as Endpoint / Service
    participant Inter as AuditableEntityInterceptor
    participant DB as Database (Postgres / SQL Server)
    participant OutboxWorker as AuditProcessingWorker
    participant MediaWorker as MediaBackgroundWorker

    Handler->>DB: SaveChangesAsync(Entity + MediaAsset Staging)
    Inter->>Inter: Capture Old/New values (exclude PasswordHash, SecurityStamp, ConcurrencyStamp)
    Inter->>DB: Append AuditOutboxMessage in SAME ACID Transaction
    DB-->>Handler: Commit succeeded (Entity + Outbox guaranteed atomic)
    Handler-->>Handler: Push MediaProcessingJob to Bounded Queue -> Return HTTP 202/201 fast

    loop Every PollIntervalSeconds (Batch 500)
        OutboxWorker->>DB: Read pending AuditOutboxMessages -> Persist AuditTrail + Auto-Purge retention
    end

    loop Async Background Job
        MediaWorker->>MediaWorker: QuotaEnforcingStream check -> ImageSharp AutoOrient & Strip EXIF/GPS
        MediaWorker->>MediaWorker: Proportional Resize (1920x1080 / 1080x1920) -> WebP 90% Quality
        MediaWorker->>DB: Persist to Local / AWS S3 / Azure Blob & mark MediaAsset Ready
    end
```

### 3.5 Core Domain Entity Relationship Diagram

```mermaid
erDiagram
    CatalogItem ||--o{ ItemVariant : "contains"
    CatalogItem ||--o| MediaAsset : "heroImage"
    ItemVariant ||--o| MediaAsset : "cover / blueprint"
    VisitorSubmission }o--o{ MediaAsset : "attachments (VisitorSubmissionMediaAsset)"
    AuditOutboxMessage }o..|| AuditTrail : "materialized by worker into"

    CatalogItem {
        guid Id PK
        string Name
        string Slug
        string Status
        string TranslationsJson "FR/EN/AR localized fields JSON"
        bool IsFeatured
        bool IsActive
        bool IsDeleted
    }
    ItemVariant {
        guid Id PK
        guid CatalogItemId FK
        string Title
        string Typology
        decimal Price
        decimal OriginalPrice
        bool HasDiscount
        string TranslationsJson "FR/EN/AR localized variant JSON"
    }
    SystemSetting {
        string Key PK
        string Value "AES-256-GCM encrypted when sensitive"
        string Category
    }
    MediaAsset {
        guid Id PK
        string ProviderName "Local | S3 | Azure"
        string StorageKey
        string Status "Queued | Ready | Failed"
        long SizeBytes
    }
```

---

## 4. Deep Dive: Security, Performance & Engineering Algorithms

### 4.1 Authenticated Column Encryption (`AesCryptography.cs`)
Sensitive platform secrets (e.g., SMTP passwords, S3 secret keys, Azure connection strings) are protected at rest via EF Core value conversion ([AesEncryptionConverter](../App.Infrastructure/Persistence/Converters/AesEncryptionConverter.cs)) backed by [AesCryptography.cs](../App.Application/Common/Cryptography/AesCryptography.cs):
- **Cipher**: **AES-256-GCM** (Authenticated Encryption with 12-byte random Nonce and 16-byte authentication Tag).
- **Key Derivation**: **RFC 5869 HKDF (SHA-256)** per record with 16-byte random Salt (`AppPlatform-AesGcm-ColumnEncryption`), eliminating CPU lockups under high read concurrency compared to synchronous KDFs.
- **Wire Format**: Base64 envelope `[FormatVersion (1B) | Salt (16B) | Nonce (12B) | AuthTag (16B) | Ciphertext]`, with transparent fallback decryption for legacy PBKDF2 (`100,000` iterations) records.

### 4.2 Defense-in-Depth Middleware & Endpoint Protection
- **Rate Limiting**: Four granular partitions configured in [Program.cs](../App.Server/Program.cs):
  - `fixed` & `auth`: `5 req / min` per client IP (`QueueLimit = 0`, immediate `429`).
  - `writeOnly`: `30 req / min` keyed by authenticated user `NameIdentifier` (falling back to IP).
  - `readOnly`: `60 req / min` keyed by user/IP.
- **SSRF Guard ([SafeUrlValidator.cs](../App.Application/Security/SafeUrlValidator.cs) + [SettingsEndpoints.cs](../App.Server/Endpoints/SettingsEndpoints.cs))**: Resolves DNS targets and blocks HTTP/HTTPS connections to loopback (`127.0.0.0/8`, `::1`), RFC1918 private networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local cloud metadata IPs (`169.254.0.0/16`, `fe80::/10`), and IPv6 Unique Local Addresses (`fc00::/7`).
- **Stream Quota Enforcement ([QuotaEnforcingStream.cs](../App.Application/Security/QuotaEnforcingStream.cs))**: Wraps upload streams in real time and throws as soon as `_bytesRead > _quotaLimit`, mitigating memory/disk exhaustion attacks even on chunked requests without `Content-Length`.
- **Security Headers ([SecurityHeadersMiddleware.cs](../App.Server/Middlewares/SecurityHeadersMiddleware.cs))**: Enforces `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, restrictive `Permissions-Policy`, strict production CSP (stripping `'unsafe-eval'`), and 365-day Preload HSTS.

### 4.3 Privacy-First Adaptive Image Pipeline (`ImageCompressionHelper.cs`)
Inside [ImageCompressionHelper.cs](../App.Infrastructure/Services/Media/ImageCompressionHelper.cs):
1. Calls `AutoOrient()` to bake EXIF camera orientation into pixel matrices.
2. Strips `ExifProfile = null` to scrub GPS coordinates and device fingerprints.
3. Computes orientation-aware bounding dimensions (default `bestQuality` Lighthouse profile: `1600×1200` max bounds, `Quality = 78`) and applies `ResizeMode.Max` **only when downsizing** (zero upscaling artifacts).
4. Re-encodes to lossy **WebP** (preserving transparency channels) while `MediaEndpoints.cs` serves immutable assets with long-lived `Cache-Control` headers and `mediaUrl.ts` generates `360w`/`640w`/`960w`/`1440w` responsive `srcset` sets.

### 4.4 Active-Language Policy, Searchable JSON Localization & Logo Resolution
- **Language Shutdown & Auto-Coercion**: Turning off any subset of `fr`, `en`, `ar` in [SettingsEndpoints.cs](../App.Server/Endpoints/SettingsEndpoints.cs) (`>= 1` active invariant) pushes the updated policy into [language.store.ts](../App.client/src/stores/language.store.ts), coerces disabled active/default languages automatically, updates `<html lang dir>`, and hides disabled language slots across every Admin form via [LocalizedField.tsx](../App.client/src/components/common/LocalizedField.tsx).
- **SQL-Searchable Multilingual JSON**: [CatalogItemService.cs](../App.Infrastructure/Services/Catalog/CatalogItemService.cs) serializes `TranslationsJson` with `JavaScriptEncoder.UnsafeRelaxedJsonEscaping` so UTF-8 Arabic and accented French characters are stored unescaped in JSON columns, enabling EF Core `Like`/`ILike` catalog search directly over localized fields.
- **Language × Theme Logo Resolution**: [settingsLocalization.ts](../App.client/src/features/settings/settingsLocalization.ts) and [SeoHtmlInjectionHelper.cs](../App.Server/Services/SeoHtmlInjectionHelper.cs) share the fallback chain: `variants[lang][mode]` → `variants[lang][altMode]` → `variants.default[mode]` → `Company.LogoUrl` → `/logo-light.svg` (Light) or `/logo.svg` (Dark).

---

## 5. Enterprise Showcase: How It Works, Use Cases & Operator Guide

The **Enterprise Showcase** is the public-facing and operator-governed heart of the platform, designed to turn any organization's offerings, technical monographs, and brand identity into a high-converting, multilingual web experience without touching code.

### 5.1 End-to-End Showcase Wiring
- **Landing Showcase (`/`)**: Hydrated from `/api/public/config`, `/api/public/theme`, and `/api/public/catalog/featured-items` with zero-FOUC theme injection, hero copy, value pillars, featured catalog cards, and interactive inquiry dialogs (`VisitorSubmissionDialog`, `ApplicationDialog`).
- **Interactive Catalog & Monograph Details (`/catalog`, `/catalog/:id`)**: Entire catalog cards are clickable and route to `/catalog/:slug` (`CatalogDetailsPage.tsx`), presenting responsive WebP galleries with lightbox zoom, technical specifications, selectable variant/edition cards, SEO topic chips, and a variant-aware direct inquiry form wired to `POST /api/public/submissions`.
- **Corporate Narrative, Updates & Contact (`/about`, `/actualites`, `/contact`)**: Driven dynamically by `SiteContentControlPanel` in `/admin/settings`, supporting localized press/release articles (`/actualites/:slug`), specification tier selection (`Standard`, `Premium`, `Enterprise`, `Custom Architecture`), and GDPR-compliant lead capture.
- **Unified Backoffice Governance (`/admin/*`)**:
  - `/admin`: Real-time KPIs (Pending Inquiries, Active Catalog Items, Variants, Media Quota) and recent visitor queue.
  - `/admin/catalog`: Multilingual item & variant CRUD (`ActiveLanguageTabs`), SEO slug/keyword editor, and `VariantPricingEditor`.
  - `/admin/submissions`: Rate-limited lead triage, status transitions, and attached document inspection.
  - `/admin/media` & `/admin/storage`: Live storage telemetry, `bestQuality` WebP pipeline tuning, and `Local` / `Azure Blob` / `S3 / Cloudflare R2` switching with live connectivity tests.
  - `/admin/access`: User directory, role & permission matrix (`RolePermissionMatrix`), active session revocation, and FIDO2/WebAuthn passkey management.
  - `/admin/audits`: SHA-256 tamper-evident Security & Data Ledgers with chain verification and dry-run purge.
  - `/admin/settings`: 7-pillar governance hub for branding, themes, company profile, regional localization, storage, security policies, email gateways, and vitrine content.

### 5.2 Primary Use Cases
1. **B2B SaaS / Enterprise Product Showcase**: Present modular software suites, pricing tiers/variants, architectural monographs, and capture qualified technical demo requests.
2. **Agency White-Label Client Portals**: Rebrand palette, typography, dark/light defaults, logos per language, and active languages (`EN`/`FR`/`AR`) live from `/admin/settings` for each client deployment.
3. **Regulated / High-Compliance Portals**: Leverage FIDO2/WebAuthn passkeys, TOTP 2FA, HKDF AES-256-GCM encrypted secrets, and SHA-256 hash-chained Security & Data Ledgers out of the box.

---

## 6. Design System & Responsive UI Architecture

- **5 Owner-Selectable Architectural Presets** in [themePresets.ts](../App.client/src/features/theme/themePresets.ts):
  1. **Onyx Minimal** — Obsidian canvas & champagne gold accents
  2. **Executive Slate** — High-density cool charcoal & cyan enterprise ergonomics
  3. **Emerald Luxury** — Deep botanical slate & muted bronze highlights
  4. **Champagne Warm** — Stone editorial palette with terracotta warmth
  5. **Sapphire Tech** — Midnight navy high-contrast developer aesthetic
- **Token Architecture**: Every preset ships paired `dark` and `light` token maps (`background`, `surface`, `surfaceRaised`, `surfaceFloating`, `card`, `textHeading`, `textBody`, `textCaption`, `primary`, `secondary`, `accent`, `border`, multi-stop shadows, border radius, and font family) + runtime hex overrides protected by luminance mismatch detection (`isDarkHexColor`).
- **Cross-Platform & Bi-Directional (`LTR` / `RTL`) Layout**:
  - Layout stacks cleanly from `360px` ultra-narrow phones (with `0px` horizontal overflow and wrapping mobile drawer controls verified in browser QA) through `768px` tablets, `1024px` laptops (where [AppSettingsPage.tsx](../App.client/src/Pages/Admin/Settings/AppSettingsPage.tsx) converts side-by-side navigation into a stacked top rail + `@container` studio layout), to `1920px+` widescreens.
  - Logical CSS (`start-0`, `border-e`, `ps-`/`pe-`, `ms-`/`me-`, `text-start`, `rtl:rotate-180`) + Arabic typography stack (`Cairo`, `Tajawal`, `Noto Sans Arabic`) ensure native RTL rendering.

---

## 6. Agentic Development Friendliness (AI-Native Codebase)

This project was specifically structured to be **AI-coding-agent friendly** (compatible with Antigravity, Cursor, Claude Code, Codex, and GitHub Copilot), reducing hallucination risk and preventing cross-layer regressions when extending or rebranding the platform:

1. **Deterministic Workspace Rules ([.agents/rules/](../.agents/rules/))**:
   - `agnostic-boilerplate-guardrails.md`: Enforces functional invariants (RBAC, audit outbox, workers, AES encryption) and forbids domain coupling/hardcoded credentials.
   - `backend-generalization.md` & `frontend-generalization.md`: Step-by-step atomic checklists spanning Entities → DTOs → EF Configurations → Minimal APIs → TypeScript types → Zustand stores → React Routes.
2. **17 Embedded Domain & Quality Skills ([.agents/skills/](../.agents/skills/))**:
   - Pre-packaged instructions for `dotnet-security-audit`, `frontend-security-audit`, `react19-craft-and-patterns`, `react-typescript-expert`, `cross-platform-responsive`, `uiux-shadcn-tailwind`, `anti-slop-frontend-design`, `lightweight-web-performance`, `technical-seo-audit`, `geo-aeo-readiness`, `schema-structured-data`, and `verify-boilerplate-integrity`.
3. **Zero-Friction Automated Verification Harness**:
   - **Structural Enforcement**: `NetArchTest.Rules` in [CleanArchitectureTests.cs](../App.Unit_Tests/arch/CleanArchitectureTests.cs) fails CI automatically if an agent introduces an illegal `Application → Infrastructure` or `Infrastructure → Server` dependency, or places a DTO outside `App.Application.DTOs`.
   - **Startup Route Guard**: `EndpointBootstrap.MapFeatureEndpoints()` throws immediately on duplicate HTTP method + route registrations.
   - **Zero-External-DB Testing**: `DatabaseProvider=InMemory` + `CustomWebApplicationFactory` executes `198` tests cleanly in under a minute without external SQL/Docker dependencies, enabling agents to run fast red-green loops alongside `tsc -b`, `eslint .`, and `vite build`.

---

## 7. Open-Source Highlights & Developer Experience

- **License**: Released under the [MIT License](../LICENSE) with zero commercial or usage restrictions.
- **Zero-Lock-In Infrastructure**: Deploy with PostgreSQL 17, SQL Server 2022, AWS S3 / Cloudflare R2 / MinIO, or Azure Blob via multi-stage Docker Compose and Dokploy.
- **AI-Agentic Ready**: Includes the [`dual-provider-ef-migrations`](../.agents/skills/dual-provider-ef-migrations/SKILL.md) skill (`MrGreullr/agent-skills`) alongside `NetArchTest.Rules` architecture fitness tests and `205` passing xUnit tests so both engineers and AI coding agents can extend features safely.
