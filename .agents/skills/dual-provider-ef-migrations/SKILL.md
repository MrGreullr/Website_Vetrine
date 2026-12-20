---
name: dual-provider-ef-migrations
description: >-
  Guides scaffolding, configuring, and verifying dual SQL Server and PostgreSQL EF Core migrations
  from a single shared DbContext using separate migration assemblies, provider-specific model
  mappings (xmin vs RowVersion, quoted index filters, raw SQL locks), and automated drift tests.
  Use when adding migrations, configuring dual providers, or debugging migration drift.
license: MIT
compatibility: .NET 8/9/10, Entity Framework Core, Npgsql, dotnet-ef CLI
---

# Dual-Provider EF Core Migrations Skill

Use this skill whenever:
- Adding or modifying EF Core entities, configurations, or migrations in a dual SQL Server + PostgreSQL solution.
- Setting up a separate `*.Migrations.PostgreSql` assembly alongside an existing SQL Server `*.Infrastructure` project.
- Auditing or fixing migration drift, `PendingModelChangesWarning`, concurrency token mismatches, or provider-specific SQL bugs.

---

## 1. Architecture Pattern

Keep **one shared `DbContext` and `IEntityTypeConfiguration<T>` layer**, and split **only** the generated migrations and `ModelSnapshot` into provider-specific assemblies:

1. **Primary / SQL Server project** (`MyApp.Infrastructure/Migrations`): holds `AppDbContext`, entity configurations, `DatabaseBootstrap`, `DbContextFactory`, and SQL Server migrations.
2. **PostgreSQL migrations project** (`MyApp.Migrations.PostgreSql/Migrations`): references `MyApp.Infrastructure` + `Npgsql.EntityFrameworkCore.PostgreSQL`; holds only PostgreSQL migrations and its `AppDbContextModelSnapshot`.
3. **Host / Startup project** (`MyApp.Api`): references **both** projects so `MyApp.Migrations.PostgreSql.dll` is always copied to build and publish outputs.

---

## 2. Provider Wiring Checklist

### A. Runtime Registration (`DatabaseBootstrap`)
- Read `DatabaseProvider` from `IConfiguration` (default `"SqlServer"`).
- When `PostgreSql`:
  - Read `PostgresConnection` (fallback to `DefaultConnection`).
  - Configure `UseNpgsql(conn, npgsql => { npgsql.MigrationsAssembly("MyApp.Migrations.PostgreSql"); npgsql.EnableRetryOnFailure(3, TimeSpan.FromSeconds(5), null); })`.
- When `SqlServer`:
  - Configure `UseSqlServer(conn, sql => sql.EnableRetryOnFailure(3, TimeSpan.FromSeconds(5), null))`.
- Log `RelationalEventId.PendingModelChangesWarning` (EF Core 9+) in runtime options so dev startup isn't bricked, while enforcing `HasPendingModelChanges() == false` in unit tests.
- If providers are ever switched within the same `IServiceProvider` (or `AddDbContextPool`), implement `IModelCacheKeyFactory` keyed by provider name.

### B. Design-Time Factory (`IDesignTimeDbContextFactory<TContext>`)
- Load `appsettings.json`, optional `appsettings.Development.json`, and **`.AddEnvironmentVariables()` last**.
- Walk parent directories to locate the startup project directory regardless of current working directory.
- Switch `UseNpgsql` (with `.MigrationsAssembly(...)`) vs `UseSqlServer` based on `DatabaseProvider`.
- This allows targeting either provider via environment variables without editing committed JSON files.

---

## 3. Model & Query Portability Rules

> Note: `Database.IsNpgsql()` / `Database.IsSqlServer()` are on `DbContext.Database` inside `OnModelCreating`, not inside `IEntityTypeConfiguration<T>`. Keep provider-specific overrides in `OnModelCreating` (or inject a provider flag).

1. **Filtered Indexes**:
   - Quote physical column names by provider (adjust casing if using snake_case conventions):
     ```csharp
     .HasFilter(Database.IsNpgsql() ? "\"ColumnName\" IS NULL" : "[ColumnName] IS NULL")
     ```
2. **Optimistic Concurrency (`RowVersion` vs `xmin`)**:
   - On Npgsql (`Database.IsNpgsql()`), ignore `byte[] RowVersion` properties and map PostgreSQL's `xmin` system column instead:
     ```csharp
     builder.Entity<MyEntity>().Ignore(x => x.RowVersion);
     builder.Entity<MyEntity>().Property<uint>("xmin").IsRowVersion();
     ```
   - On SQLite (if used in tests), assign `.HasDefaultValue(new byte[] { 1 })` to `RowVersion`.
3. **Default Values**:
   - Never use provider-specific `HasDefaultValueSql("GETUTCDATE()")` or `HasDefaultValueSql("NEWID()")`. Initialize defaults in C# entity properties or EF value generators.
4. **Case Sensitivity**:
   - Do not rely on SQL Server's case-insensitive collation. Normalize lookup/unique keys (emails, slugs, codes) in C# (e.g., `.ToLowerInvariant()`) before saving and querying.
5. **Raw SQL & Row Locking**:
   - Always branch on `context.Database.IsSqlServer()` vs `context.Database.IsNpgsql()` (plus a LINQ fallback for InMemory/SQLite), and do not chain `.Where()` / `.Include()` after locking `FromSqlInterpolated` queries:
     - SQL Server locking: `WITH (UPDLOCK, READPAST, ROWLOCK)` / `WITH (UPDLOCK, HOLDLOCK)`
     - PostgreSQL locking: `FOR UPDATE SKIP LOCKED` with double-quoted `"Table"` / `"Column"` identifiers.

---

## 4. Workflow: Adding a Synchronized Migration

Whenever the EF Core model changes, generate **both** migrations in the same task:

### PowerShell
```powershell
# 1. SQL Server migration
dotnet ef migrations add <MigrationName> `
  --project MyApp.Infrastructure `
  --startup-project MyApp.Api `
  --context AppDbContext

# 2. PostgreSQL migration
$env:DatabaseProvider = "PostgreSql"
dotnet ef migrations add <MigrationName> `
  --project MyApp.Migrations.PostgreSql `
  --startup-project MyApp.Api `
  --context AppDbContext
Remove-Item Env:DatabaseProvider
```

### Bash
```bash
# 1. SQL Server migration
dotnet ef migrations add <MigrationName> \
  --project MyApp.Infrastructure \
  --startup-project MyApp.Api \
  --context AppDbContext

# 2. PostgreSQL migration
DatabaseProvider=PostgreSql dotnet ef migrations add <MigrationName> \
  --project MyApp.Migrations.PostgreSql \
  --startup-project MyApp.Api \
  --context AppDbContext
```

### Rollback / Remove Last Migration (Before Applying)
Remove from **both** providers if a migration was scaffolded in error:
```powershell
dotnet ef migrations remove --project MyApp.Infrastructure --startup-project MyApp.Api --context AppDbContext

$env:DatabaseProvider = "PostgreSql"
dotnet ef migrations remove --project MyApp.Migrations.PostgreSql --startup-project MyApp.Api --context AppDbContext
Remove-Item Env:DatabaseProvider
```

---

## 5. Mandatory Automated Drift Verification

Every dual-provider project must include unit tests (using `IMigrationsAssembly`, `IMigrator`, and `HasPendingModelChanges()`, requiring **no live DB**—dummy connection strings work offline) that assert:
1. Each provider resolves its own `IMigrationsAssembly` and non-null `ModelSnapshot`.
2. `Assert.False(context.Database.HasPendingModelChanges())` for **both** `SqlServer` and `PostgreSql`.
3. `IMigrator.GenerateScript()` on `PostgreSql` emits native types (`uuid`, `timestamp with time zone`, `GENERATED BY DEFAULT AS IDENTITY`) and zero SQL Server tokens (`uniqueidentifier`, `nvarchar`, `datetime2`, `rowversion`, `[...]`, `"xmin" xid`).

Run verification after every migration change:
```powershell
dotnet test <TestsProject> --filter "<MigrationTestsFilter>"
```

---

## Reference Documentation

For complete copy-pasteable implementations (`DatabaseBootstrap`, `DbContextFactory`, zero-DB `CreateServices` test helpers), Mermaid diagrams, and comparisons with Microsoft's EF Core docs, see [references/dual-provider-guide.md](references/dual-provider-guide.md).
