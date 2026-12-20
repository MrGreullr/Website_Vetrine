# 🚀 Enterprise Application Boilerplate (.NET + React)

> **Clean, domain-agnostic, production-grade enterprise application boilerplate built with .NET Clean Architecture, Minimal APIs, React 19, TypeScript, and Tailwind CSS.**

This repository is a fully functional, domain-agnostic foundation designed for building high-scale, resilient **Enterprise Showcases**, SaaS platforms, and backoffice governance portals. It preserves 100% of underlying Clean Architecture patterns, authentication/RBAC, FIDO2/WebAuthn passkeys, SHA-256 tamper-evident audit ledgers, background workers, multi-provider media optimization, and dynamic white-label theming.

> **Deep-Dive Documentation:**
> - [Enterprise Showcase Presentation & Buyer Dossier](Documentation/ENTERPRISE_SHOWCASE_PRESENTATION.md) — Architecture topology, use cases, operator guide, and security algorithms.
> - [Architecture & Component Guide](Documentation/ARCHITECTURE_AND_COMPONENT_GUIDE.md) — Subsystem wiring, EF Core models, Minimal APIs, and developer extension recipes.
> - [Dual-Provider EF Core Migrations](Documentation/DUAL_PROVIDER_EF_CORE_MIGRATIONS.md) — Single-`DbContext` SQL Server + PostgreSQL migration architecture and zero-DB drift verification.
> - [AI Agent Skill (`dual-provider-ef-migrations`)](.agents/skills/dual-provider-ef-migrations/SKILL.md) — Included from [`MrGreullr/agent-skills`](https://github.com/MrGreullr/agent-skills) for EF Core migration workflows.

---

## 🌟 Key Highlights & Capabilities

### 📦 Agnostic Catalog & Item Hierarchy
- **Catalog Management (`/api/catalog` & `/api/admin/catalog`):** Full CRUD for catalog items, variants, dynamic specifications, statistics, and overview galleries.
- **Dynamic Search & Filtering:** Database-driven filters for categories, statuses, and locations with URL query synchronization.
- **Public & Admin Portals:** Pre-built public showcase with grid/list view modes, item comparison, and backoffice administration hub (`/admin/catalog`).

### 🔐 Authentication, FIDO2 Passkeys & RBAC
- **JWT & Refresh Tokens:** Secure token rotation, HttpOnly cookie support, and blacklist tracking (`JwtBlacklist`).
- **FIDO2 / WebAuthn & TOTP 2FA:** Hardware passkey registration/login (`UserHardwareKey`, `WebAuthnService`) alongside TOTP 2FA and recovery codes.
- **Granular Permissions:** Declarative permission authorization handlers (`PermissionAuthorizationHandler`) synced to the Admin Role Permission Matrix (`/admin/access`).

### 🛡️ Enterprise Security & SHA-256 Audit Ledgers
- **Dual Tamper-Evident Ledgers:** Sequential SHA-256 hash-chained **Security Ledger** and **Data Ledger** (`AuditableEntityInterceptor` + `AuditOutboxMessage`) with live integrity verification and dry-run purge (`/admin/audits`).
- **Column-Level Encryption:** High-performance RFC 5869 HKDF key derivation with AES-256-GCM (`AesEncryptionConverter`) for sensitive configurations.
- **Rate Limiting & SSRF Guard:** Pre-configured rate limiting partitions (`readOnly`, `writeOnly`, `auth`) and DNS-level `SafeUrlValidator`.

### 🖼️ Storage & Lighthouse-Ready Media Pipeline
- **Multi-Provider Storage:** Plug-and-play adapters for Local Disk, Azure Blob, and AWS S3 / Cloudflare R2 (`IStorageProviderResolver`) with live connectivity tests (`/admin/storage`).
- **Automated WebP Optimization:** Background image optimization (`ImageCompressionHelper`: WebP `Q=78`, `1600×1200` `bestQuality` profile), EXIF/GPS stripping, responsive `srcset` (`360w–1440w`), and immutable `Cache-Control` headers.

### 🌐 Multilingual & RTL Ready (EN / FR / AR)
- **Trilingual Dictionary:** Complete dictionaries for English (`en`), French (`fr`), and Arabic (`ar`).
- **Bi-Directional RTL/LTR:** Automatic document direction switching (`dir="rtl"`) with Tailwind CSS logical properties.

---

## 🏛️ System Architecture

The solution adheres strictly to **Clean Architecture** principles:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        App.client (Frontend)                           │
│        React 19 + Vite + Tailwind CSS + Zustand + react-i18next        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP / HTTPS (JSON) + SignalR (WSS)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                         App.Server (Web API)                           │
│        ASP.NET Core Minimal APIs + Middlewares + Bootstrappers         │
└───────────────────┬────────────────────────────────┬───────────────────┘
                    │                                │
                    ▼                                ▼
┌──────────────────────────────────────┐  ┌──────────────────────────────┐
│       App.Application (Core)         │  │ App.Infrastructure (Adapters)│
│ Interfaces + DTOs + Contracts + Sec  │◄─┤ EF Core + Identity + Media   │
└───────────────────┬──────────────────┘  │ Workers + MailKit + S3/MinIO │
                    │                     └──────────────┬───────────────┘
                    ▼                                    │
┌──────────────────────────────────────┐                 │
│         App.Domain (Enterprise)      │◄────────────────┘
│  Entities + Enums + Audit Contracts  │
└──────────────────────────────────────┘
```

### Layer Breakdown

| Project | Responsibility | Key Technologies |
|---|---|---|
| **`App.Domain`** | Enterprise domain models, enums, soft-delete (`ISoftDeletable`), and auditing contracts (`IAuditableEntity`). | Pure C#, Zero Dependencies |
| **`App.Application`** | Core service interfaces, DTOs, security constants, and validation rules. | MediatR conventions, FluentValidation |
| **`App.Infrastructure`** | EF Core `ApplicationDbContext`, Identity, HKDF AES-256 encryption, storage adapters (Local, S3), background workers. | EF Core, PostgreSQL / SQL Server, MailKit |
| **`App.Server`** | ASP.NET Core Minimal APIs, rate limiting, Serilog structured logging, global exception handling, and SPA routing. | ASP.NET Core Minimal APIs |
| **`App.client`** | Modern React SPA with responsive luxury UI, multi-language support, and SEO helmets. | React 19, TypeScript, Vite, Tailwind CSS |
| **`App.Unit_Tests`** | Automated test suite for domain rules, services, endpoints, and security policies (`205` tests passing). | xUnit, Moq, FluentAssertions, NetArchTest |

---

## 🚀 Quickstart Guide

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js (v22+) & npm](https://nodejs.org/)
- [Docker & Docker Compose](https://www.docker.com/) (recommended) **or** local [PostgreSQL 17+](https://www.postgresql.org/) / SQL Server

---

### 1. Environment Configuration (`.env` Placement & Format)

`App.Server/Program.cs` automatically loads `.env` files at startup (skipped in `Testing`) by searching:
1. **Repository root** (`../.env` relative to `App.Server/`) — **recommended** so one `.env` serves both `docker compose` and `dotnet run`.
2. **Current working directory** (`.env`).
3. **`App.Server/`** (`App.Server/.env`).

Environment-specific overrides (`.env.Development`, `.env.Production`, `.env.local`) are also supported, and `__` keys (e.g., `Jwt__Secret`) map automatically to .NET configuration (`Jwt:Secret`).

Copy the template files before running:
```bash
cp .env.example .env
cp App.Server/appsettings.Template.json App.Server/appsettings.Development.json
```

#### Required Entry Values in `.env`
At minimum, set these four values before your first run:
- `POSTGRES_PASSWORD` (for Docker/PostgreSQL)
- `Jwt__Secret` (at least 32 characters)
- `SecuritySettings__EncryptionKey` (**exactly 32 ASCII characters** for AES-256-GCM)
- `Seed__AdminPassword` (initial SuperAdmin password for `Seed__AdminEmail`)

Quick key generation (PowerShell):
```powershell
# 32-char EncryptionKey
-join ((48..57 + 65..90 + 97..122) | Get-Random -Count 32 | ForEach-Object {[char]$_})
```

#### `.env` Format (`.env.example`)
```dotenv
# Host / Container Port
PORT=8080

# Database Provider: PostgreSql | SqlServer | InMemory
DatabaseProvider=PostgreSql

# PostgreSQL (used by docker-compose.yml)
POSTGRES_DB=app_db
POSTGRES_USER=app_user
POSTGRES_PASSWORD=YOUR_STRONG_POSTGRES_PASSWORD

# Connection Strings (required unless DatabaseProvider=InMemory)
ConnectionStrings__DefaultConnection=Host=postgres;Port=5432;Database=app_db;Username=app_user;Password=YOUR_STRONG_POSTGRES_PASSWORD;
ConnectionStrings__PostgresConnection=Host=postgres;Port=5432;Database=app_db;Username=app_user;Password=YOUR_STRONG_POSTGRES_PASSWORD;

# Security Secrets (Required on startup)
Jwt__Secret=CHANGE_THIS_TO_A_SECURE_KEY_AT_LEAST_32_CHARS_LONG!
SecuritySettings__EncryptionKey=12345678901234567890123456789012

# Public Portal URL (CORS & OpenGraph)
FrontendUrl=https://example.com

# Initial Admin Seeding
Seed__AdminEmail=admin@example.com
Seed__AdminPassword=CHANGE_THIS_STRONG_ADMIN_PASSWORD!
Seed__EnableAdminSeed=true
Seed__EnableSampleData=true

# Email (set UseMock=false and configure SMTP for production)
EmailSettings__UseMock=true

# Media Storage: Local | Azure | S3
MediaSettings__ActiveProvider=Local
```

---

### 2. Option A — Run Full Stack with Docker & Dokploy (Recommended)

The repository includes a multi-stage [Dockerfile](Dockerfile) (Node 22 frontend build + .NET 10 runtime on port `8080` with `/health` check) and [docker-compose.yml](docker-compose.yml) (`postgres:17-alpine`, Traefik disabled on the DB service, and persistent volumes for `DataProtection-Keys`, `wwwroot/uploads`, and `App_Data/logs`).

**Local Docker Compose:**
```bash
cp .env.example .env
# Edit .env with your passwords/secrets and set Host=postgres in ConnectionStrings
docker compose up -d --build
```
Then open `http://localhost:8080` and sign in at `/login` with `Seed__AdminEmail` / `Seed__AdminPassword`.

**Dokploy (Docker Compose):**
1. Create a **Compose** service pointing to your Git repository and `docker-compose.yml`.
2. Paste your `.env` values into Dokploy's **Environment** tab (`POSTGRES_PASSWORD`, `Jwt__Secret`, `SecuritySettings__EncryptionKey`, `Seed__AdminPassword`, and `FrontendUrl`).
3. Configure your domain in Dokploy to route to service `app` on internal port **`8080`** (healthcheck: `/health`).

---

### 3. Option B — Run Locally Without Docker (.NET + Vite)

1. **Zero-setup InMemory mode** (no database server required): set `DatabaseProvider=InMemory` in `.env`.
   **Or local PostgreSQL / SQL Server**: set `DatabaseProvider=PostgreSql` (with `Host=localhost;...`) or `DatabaseProvider=SqlServer` (with `Server=(localdb)\\MSSQLLocalDB;...`).
2. Start the backend API (migrations & sample seeding run automatically on startup):
   ```bash
   dotnet build App.slnx
   dotnet run --project App.Server/App.Server.csproj
   ```
3. In a second terminal, start the React 19 dev server:
   ```bash
   cd App.client
   npm install
   npm run dev
   ```
4. Visit `http://localhost:5173` and sign in with `Seed__AdminEmail` / `Seed__AdminPassword`.

---

### 4. Running Tests & Verification
```bash
dotnet test App.Unit_Tests/App.Unit_Tests.csproj
cd App.client && npm run build
```

---

## 📄 License
This project is licensed under the MIT License.
