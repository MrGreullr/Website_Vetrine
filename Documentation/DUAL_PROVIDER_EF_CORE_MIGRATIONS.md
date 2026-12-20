# Dual-Provider EF Core Migrations (SQL Server & PostgreSQL) From a Single `DbContext`

Supporting **both SQL Server and PostgreSQL** in a single .NET application is a common requirement for multi-tenant SaaS platforms, on-premise/cloud-hybrid deployments, and open-source enterprise boilerplates. Yet anyone who tries to share one `Migrations/` folder across both providers quickly hits a wall: EF Core bakes provider-specific column types, identity annotations, and SQL dialects directly into generated migration files and `ModelSnapshot`s.

This guide presents a **production-hardened, single-`DbContext` architecture** that keeps SQL Server and PostgreSQL migrations isolated, handles real-world provider differences (concurrency tokens, filtered indexes, default values, case sensitivity, and row-level locking), explains exactly how EF Core CLI tools (`dotnet ef`) behave under the hood, and enforces **automated zero-DB drift detection** in CI.

---

## Table of Contents

1. [Why One `Migrations/` Folder Cannot Serve Both Providers](#1-why-one-migrations-folder-cannot-serve-both-providers)
2. [Architecture: One Shared Model, Two Isolated Migration Assemblies](#2-architecture-one-shared-model-two-isolated-migration-assemblies)
3. [Runtime & Design-Time Wiring](#3-runtime--design-time-wiring)
4. [Handling Provider-Specific Differences Without Breaking Sync](#4-handling-provider-specific-differences-without-breaking-sync)
5. [How EF Core & `dotnet ef` Tools Act Under the Hood](#5-how-ef-core--dotnet-ef-tools-act-under-the-hood)
6. [Day-to-Day Workflow: Adding, Updating & Rolling Back Migrations](#6-day-to-day-workflow-adding-updating--rolling-back-migrations)
7. [Automated Drift Detection (Without a Live Database)](#7-automated-drift-detection-without-a-live-database)
8. [Comparison With Microsoft's Official EF Core Documentation](#8-comparison-with-microsofts-official-ef-core-documentation)

---

## 1. Why One `Migrations/` Folder Cannot Serve Both Providers

When you run `dotnet ef migrations add`, EF Core compares your current `DbContext` model against the `ModelSnapshot` and emits C# `migrationBuilder` calls **annotated for the active provider**:

| Concern | SQL Server (`Microsoft.EntityFrameworkCore.SqlServer`) | PostgreSQL (`Npgsql.EntityFrameworkCore.PostgreSQL`) |
|---|---|---|
| **GUID / UUID** | `uniqueidentifier` | `uuid` |
| **Strings** | `nvarchar(max)` / `nvarchar(n)` | `text` / `character varying(n)` |
| **Timestamps** | `datetime2` | `timestamp with time zone` |
| **Auto-increment** | `SqlServer:Identity` (`1, 1`) | `Npgsql:ValueGenerationStrategy` (`IdentityByDefaultColumn`) |
| **Concurrency token** | `byte[]` (`rowversion` / `timestamp`) | `uint` system column `xmin` (`xid`) |
| **Filtered index** | `[ProcessedOn] IS NULL` | `"ProcessedOn" IS NULL` |
| **Row locking** | `WITH (UPDLOCK, READPAST, ROWLOCK)` | `FOR UPDATE SKIP LOCKED` |

Trying to run SQL Server migrations against PostgreSQL (or vice versa) fails at migration time or produces broken schemas.

---

## 2. Architecture: One Shared Model, Two Isolated Migration Assemblies

Instead of duplicating entities or maintaining separate `DbContext` subclasses across repositories and services, we keep **one `AppDbContext`** and **one set of `IEntityTypeConfiguration<T>` classes**, and split **only the compiled migrations and `ModelSnapshot`** into two assemblies:

```mermaid
flowchart TB
    Domain["MyApp.Domain<br/>(Entities, Enums, Value Objects)"]
    Infra["MyApp.Infrastructure<br/>• Shared AppDbContext<br/>• IEntityTypeConfiguration&lt;T&gt;<br/>• DatabaseBootstrap &amp; DesignTimeFactory<br/>• Migrations/ (SQL Server)"]
    PgMig["MyApp.Migrations.PostgreSql<br/>• Migrations/ (PostgreSQL only)<br/>• PostgreSQL ModelSnapshot"]
    Host["MyApp.Api (API / Host)<br/>• References BOTH assemblies<br/>• Selects provider via DatabaseProvider"]
    Tests["MyApp.Tests<br/>• Verifies HasPendingModelChanges() == false<br/>• Validates generated DDL scripts"]

    Infra --> Domain
    PgMig --> Infra
    Host --> Infra
    Host --> PgMig
    Tests --> Infra
    Tests --> PgMig
```

### Critical Dependency Rule (Avoid Circular References)
- `MyApp.Migrations.PostgreSql` **references** `MyApp.Infrastructure` (so it can see `AppDbContext`).
- `MyApp.Infrastructure` **must never reference** `MyApp.Migrations.PostgreSql`.
- `MyApp.Api` **references both** `MyApp.Infrastructure` and `MyApp.Migrations.PostgreSql` so `MyApp.Migrations.PostgreSql.dll` is always included in `bin/` and Docker/publish outputs.

---

## 3. Runtime & Design-Time Wiring

### Runtime Registration (`DatabaseBootstrap.cs`)

Register `IDbContextFactory<AppDbContext>` (and scoped `AppDbContext`) and branch on a single configuration key (`DatabaseProvider`: `"SqlServer"` or `"PostgreSql"`):

```csharp
public static class DatabaseBootstrap
{
    public const string PostgreSqlMigrationsAssembly = "MyApp.Migrations.PostgreSql";

    public static IServiceCollection AddAppDatabase(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddDbContextFactory<AppDbContext>((sp, options) =>
        {
            var config = sp.GetService<IConfiguration>() ?? configuration;
            var provider = config.GetValue("DatabaseProvider", "SqlServer") ?? "SqlServer";

            // EF Core 9+: Log pending model changes instead of crashing startup in dev;
            // automated unit tests enforce zero drift strictly.
            // (Remove this line if targeting EF Core 8.)
            options.ConfigureWarnings(w =>
                w.Log(RelationalEventId.PendingModelChangesWarning));

            if (provider.Equals("PostgreSql", StringComparison.OrdinalIgnoreCase))
            {
                var pgConn = config.GetConnectionString("PostgresConnection")
                          ?? config.GetConnectionString("DefaultConnection");

                options.UseNpgsql(pgConn, npgsql =>
                {
                    npgsql.MigrationsAssembly(PostgreSqlMigrationsAssembly);
                    npgsql.EnableRetryOnFailure(3, TimeSpan.FromSeconds(5), null);
                });
            }
            else
            {
                var sqlConn = config.GetConnectionString("DefaultConnection");

                options.UseSqlServer(sqlConn, sql =>
                    sql.EnableRetryOnFailure(3, TimeSpan.FromSeconds(5), null));
            }
        }, ServiceLifetime.Scoped);

        services.AddScoped(p =>
            p.GetRequiredService<IDbContextFactory<AppDbContext>>().CreateDbContext());

        return services;
    }
}
```

### Design-Time Factory (`DbContextFactory.cs`)

Place an `IDesignTimeDbContextFactory<AppDbContext>` in `MyApp.Infrastructure` that layers **environment variables on top of `appsettings.json`**. This lets EF Core CLI tools target either provider without editing committed config files:

```csharp
public class DbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var startupDir = FindStartupDirectory(Directory.GetCurrentDirectory(), "MyApp.Api");

        var configuration = new ConfigurationBuilder()
            .SetBasePath(startupDir)
            .AddJsonFile("appsettings.json", optional: false)
            .AddJsonFile("appsettings.Development.json", optional: true)
            .AddEnvironmentVariables() // Allows DatabaseProvider=PostgreSql override at CLI time
            .Build();

        var builder = new DbContextOptionsBuilder<AppDbContext>();
        var dbProvider = configuration.GetValue("DatabaseProvider", "SqlServer");

        if (dbProvider!.Equals("PostgreSql", StringComparison.OrdinalIgnoreCase))
        {
            var pgConn = configuration.GetConnectionString("PostgresConnection")
                      ?? configuration.GetConnectionString("DefaultConnection");

            builder.UseNpgsql(pgConn, npgsql =>
                npgsql.MigrationsAssembly(DatabaseBootstrap.PostgreSqlMigrationsAssembly));
        }
        else
        {
            builder.UseSqlServer(configuration.GetConnectionString("DefaultConnection"));
        }

        return new AppDbContext(builder.Options);
    }

    private static string FindStartupDirectory(string startDir, string startupProjectName)
    {
        var dir = new DirectoryInfo(startDir);
        while (dir is not null)
        {
            var candidate = Path.Combine(dir.FullName, startupProjectName);
            if (Directory.Exists(candidate))
            {
                return candidate;
            }

            // Also support src/<StartupProject> layouts
            var srcCandidate = Path.Combine(dir.FullName, "src", startupProjectName);
            if (Directory.Exists(srcCandidate))
            {
                return srcCandidate;
            }

            dir = dir.Parent;
        }

        throw new DirectoryNotFoundException(
            $"Could not locate '{startupProjectName}' starting from '{startDir}'.");
    }
}
```

---

## 4. Handling Provider-Specific Differences Without Breaking Sync

```mermaid
flowchart TD
    Model["Shared AppDbContext.OnModelCreating()"]
    Model --> CheckNpgsql{"Database.IsNpgsql()?"}
    CheckNpgsql -- Yes --> PgFilter["Filtered Index: &quot;ProcessedOn&quot; IS NULL"]
    CheckNpgsql -- Yes --> PgXmin["Ignore byte[] RowVersion<br/>Map system uint xmin.IsRowVersion()"]
    CheckNpgsql -- No --> SqlFilter["Filtered Index: [ProcessedOn] IS NULL"]
    CheckNpgsql -- No --> SqlRV["Keep byte[] RowVersion<br/>(SQL Server rowversion)"]

    Model --> Portable["Portable Rules Across Both:<br/>• No SQL-dialect HasDefaultValueSql()<br/>• Normalize keys in C# (ToLowerInvariant)<br/>• Branch raw SQL locks by provider"]
```

> [!NOTE]
> `Database.IsNpgsql()` and `Database.IsSqlServer()` are available on `DbContext.Database` inside `AppDbContext.OnModelCreating`, **not** inside `IEntityTypeConfiguration<T>.Configure(...)`. Keep provider-agnostic mappings inside `IEntityTypeConfiguration<T>` and apply provider-specific overrides (`xmin`, `HasFilter`) in `OnModelCreating` after `ApplyConfigurationsFromAssembly(...)` (or inject a `bool isNpgsql` flag into configurations that need it).

> [!IMPORTANT]
> **Dynamic / Multi-Provider `ServiceProvider` Warning**: If your application or test suite ever switches providers within the **same** `IServiceProvider` (or uses `AddDbContextPool`), implement a custom `IModelCacheKeyFactory` that includes the active provider name in the cache key. Otherwise EF Core may serve a cached SQL Server model to Npgsql (or vice versa).

### 4.1 Optimistic Concurrency: `RowVersion` (`byte[]`) vs PostgreSQL `xmin` (`xid`)
SQL Server's auto-incrementing `rowversion` (`byte[]`) does not exist in PostgreSQL. Instead, PostgreSQL maintains a hidden system transaction ID column (`xmin`) on every table.

In `OnModelCreating`:
```csharp
if (Database.IsNpgsql())
{
    // PostgreSQL uses its system xmin column for optimistic concurrency;
    // SQL Server's byte[] rowversion columns do not exist there.
    builder.Entity<Product>().Ignore(x => x.RowVersion);
    builder.Entity<Product>().Property<uint>("xmin").IsRowVersion();

    builder.Entity<Order>().Ignore(x => x.RowVersion);
    builder.Entity<Order>().Property<uint>("xmin").IsRowVersion();
}
else if (Database.IsSqlite())
{
    // If SQLite is used for integration tests, rowversion is not auto-generated.
    builder.Entity<Product>().Property(x => x.RowVersion).HasDefaultValue(new byte[] { 1 });
    builder.Entity<Order>().Property(x => x.RowVersion).HasDefaultValue(new byte[] { 1 });
}
```
Notice that Npgsql recognizes `"xmin"` as a PostgreSQL system column: it configures optimistic concurrency checks (`WHERE "xmin" = @p`) **without generating an `"xmin" xid` column** in `CREATE TABLE` migrations.

### 4.2 Filtered Index Identifier Quoting
SQL Server uses `[Column]`, whereas PostgreSQL requires `"Column"` for PascalCase identifiers (or `"column"` if you use snake-case naming conventions—the filter string must always match the physical column name):
```csharp
builder.Entity<OutboxMessage>(entity =>
{
    entity.HasIndex(e => new { e.ProcessedOn, e.NextRetryAt, e.OccurredOn })
          .HasFilter(Database.IsNpgsql() ? "\"ProcessedOn\" IS NULL" : "[ProcessedOn] IS NULL")
          .HasDatabaseName("IX_OutboxMessages_Pending");
});
```

### 4.3 Default Values
**Avoid provider-specific SQL expressions** inside `HasDefaultValueSql(...)` such as `GETUTCDATE()` (SQL Server) vs `NOW()` / `CURRENT_TIMESTAMP` (PostgreSQL), or `NEWID()` vs `gen_random_uuid()`.
- **Best practice**: Initialize `Id = Guid.NewGuid()`, `CreatedAt = DateTime.UtcNow`, booleans, and empty strings directly in C# entity initializers or EF Core `ValueGenerator`s. That guarantees identical behavior across SQL Server, PostgreSQL, SQLite, and InMemory providers.

### 4.4 Case Sensitivity & Collations
SQL Server databases typically default to **case-insensitive (`CI`)** collations, whereas PostgreSQL defaults to **case-sensitive (`CS`)** collations:
- **Table & Column Names**: EF Core quotes PostgreSQL identifiers (`"Products"`, `"Email"`), preserving PascalCase cleanly.
- **Data Lookups & Uniqueness**: Never rely on database collation to treat `"Admin@Site.com"` and `"admin@site.com"` as equal. Always normalize lookup/unique fields (emails, slugs, codes) in C# via `.Trim().ToLowerInvariant()` (or ASP.NET Identity's `NormalizedEmail` / `NormalizedUserName`) before persisting and querying.

### 4.5 Provider-Branched Raw SQL & Row Locking
For transactional outbox workers or sequence generators where LINQ cannot express row locks, branch explicitly on `IsSqlServer()` vs `IsNpgsql()`:

```csharp
if (context.Database.IsSqlServer())
{
    messages = await context.Set<OutboxMessage>()
        .FromSqlInterpolated(
            $"SELECT TOP ({batchSize}) * FROM OutboxMessages WITH (UPDLOCK, READPAST, ROWLOCK) WHERE ProcessedOn IS NULL AND (NextRetryAt IS NULL OR NextRetryAt <= {now}) ORDER BY OccurredOn")
        .AsTracking()
        .ToListAsync(ct);
}
else if (context.Database.IsNpgsql())
{
    messages = await context.Set<OutboxMessage>()
        .FromSqlInterpolated(
            $"SELECT * FROM \"OutboxMessages\" WHERE \"ProcessedOn\" IS NULL AND (\"NextRetryAt\" IS NULL OR \"NextRetryAt\" <= {now}) ORDER BY \"OccurredOn\" LIMIT {batchSize} FOR UPDATE SKIP LOCKED")
        .AsTracking()
        .ToListAsync(ct);
}
```

> [!WARNING]
> Do **not** chain additional LINQ operators (such as `.Where(...)` or `.Include(...)`) after a locking `FromSqlInterpolated` query. EF Core wraps composed `FromSqlInterpolated` queries in an outer subquery, which can alter or break lock-hint semantics.

---

## 5. How EF Core & `dotnet ef` Tools Act Under the Hood

Understanding what `dotnet ef` actually executes prevents 90% of dual-provider headaches:

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer / CI
    participant CLI as dotnet ef CLI
    participant Startup as --startup-project (MyApp.Api)
    participant Factory as IDesignTimeDbContextFactory
    participant Target as --project (Migrations Assembly)

    Dev->>CLI: dotnet ef migrations add Foo --project ... --startup-project ...
    CLI->>Startup: Build & load runtime dependencies (Npgsql / SqlServer)
    CLI->>Factory: Look for IDesignTimeDbContextFactory&lt;AppDbContext&gt;
    Note over Factory: Reads appsettings.json + Env Vars<br/>(DatabaseProvider=PostgreSql or SqlServer)
    Factory-->>CLI: Returns configured AppDbContext
    CLI->>Target: Load existing ModelSnapshot from Target assembly
    CLI->>CLI: Diff AppDbContext.Model vs Target ModelSnapshot
    CLI->>Target: Emit &lt;Timestamp&gt;_Foo.cs + Designer.cs + updated ModelSnapshot.cs
```

### Key Behavioral Rules of `dotnet ef`
1. **`IDesignTimeDbContextFactory` bypasses `Program.cs` DI**: When EF Core tools find `IDesignTimeDbContextFactory<AppDbContext>`, they do **not** run your full web host (`WebApplication.CreateBuilder` / background workers / seeders). They call `CreateDbContext(args)` directly.
2. **`--project` vs `--startup-project`**:
   - `--project` tells EF Core **where to read/write** `Migrations/` and `ModelSnapshot.cs`.
   - `--startup-project` provides the compiled dependencies (`Npgsql.EntityFrameworkCore.PostgreSQL`, `Microsoft.EntityFrameworkCore.SqlServer`, `appsettings.json`).
3. **Why `DatabaseProvider` must match `--project`**:
   - If `DatabaseProvider` is `SqlServer` while `--project` is `MyApp.Migrations.PostgreSql`, EF Core will diff a **SQL Server model** against a **PostgreSQL `ModelSnapshot`** and generate a broken migration trying to convert every column from `uuid`/`text` to `uniqueidentifier`/`nvarchar`!
   - Always set `DatabaseProvider=PostgreSql` when targeting `MyApp.Migrations.PostgreSql`, and `SqlServer` (default) when targeting `MyApp.Infrastructure`.
4. **Runtime `Database.MigrateAsync()`**:
   - At runtime, EF Core inspects `IMigrationsAssembly` (configured via `MigrationsAssembly(...)`).
   - It reads `__EFMigrationsHistory` in the target database, compares against compiled migrations in that assembly only, and applies any pending ones in order.
   - In EF Core 9+, `PendingModelChangesWarning` is **an error by default** if your model has un-migrated changes. Logging it at runtime (`warnings.Log(RelationalEventId.PendingModelChangesWarning)`) while failing CI unit tests gives you both safe deployments and strict PR gating.

---

## 6. Day-to-Day Workflow: Adding, Updating & Rolling Back Migrations

```mermaid
flowchart LR
    A["1. Edit Entity / Configuration"] --> B["2. Scaffold SQL Server Migration<br/>(--project MyApp.Infrastructure)"]
    B --> C["3. Scaffold PostgreSQL Migration<br/>(DatabaseProvider=PostgreSql<br/>--project MyApp.Migrations.PostgreSql)"]
    C --> D["4. Run Unit Tests<br/>(HasPendingModelChanges == false)"]
    D -->|Pass| E["5. Commit Both Migration Sets Together"]
    D -->|Fail| F["Fix missing/mismatched migration"]
```

### Step 1: Add a Migration for Both Providers
Always scaffold both providers in the same commit:

**PowerShell:**
```powershell
# 1. SQL Server migration (default provider)
dotnet ef migrations add AddOrdersTable `
  --project MyApp.Infrastructure `
  --startup-project MyApp.Api `
  --context AppDbContext

# 2. PostgreSQL migration (override DatabaseProvider via env var)
$env:DatabaseProvider = "PostgreSql"
dotnet ef migrations add AddOrdersTable `
  --project MyApp.Migrations.PostgreSql `
  --startup-project MyApp.Api `
  --context AppDbContext
Remove-Item Env:DatabaseProvider
```

**Bash / macOS / Linux:**
```bash
# 1. SQL Server migration
dotnet ef migrations add AddOrdersTable \
  --project MyApp.Infrastructure \
  --startup-project MyApp.Api \
  --context AppDbContext

# 2. PostgreSQL migration
DatabaseProvider=PostgreSql dotnet ef migrations add AddOrdersTable \
  --project MyApp.Migrations.PostgreSql \
  --startup-project MyApp.Api \
  --context AppDbContext
```

### Step 2: Undo / Remove the Last Migration (Before Applying)
If you made a mistake before pushing/applying:
```powershell
# Remove SQL Server's last migration
dotnet ef migrations remove --project MyApp.Infrastructure --startup-project MyApp.Api --context AppDbContext

# Remove PostgreSQL's last migration
$env:DatabaseProvider = "PostgreSql"
dotnet ef migrations remove --project MyApp.Migrations.PostgreSql --startup-project MyApp.Api --context AppDbContext
Remove-Item Env:DatabaseProvider
```

### Step 3: Apply to a Local Database or Generate Idempotent SQL Scripts
```powershell
# Apply directly in dev
dotnet ef database update --project MyApp.Infrastructure --startup-project MyApp.Api --context AppDbContext

$env:DatabaseProvider = "PostgreSql"
dotnet ef database update --project MyApp.Migrations.PostgreSql --startup-project MyApp.Api --context AppDbContext
Remove-Item Env:DatabaseProvider

# Or generate idempotent SQL scripts for DBA / CI review
$env:DatabaseProvider = "PostgreSql"
dotnet ef migrations script --idempotent --output pg-deploy.sql `
  --project MyApp.Migrations.PostgreSql --startup-project MyApp.Api --context AppDbContext
Remove-Item Env:DatabaseProvider
```

---

## 7. Automated Drift Detection (Without a Live Database)

The biggest risk in dual-provider setups is human error: a developer adds a migration to SQL Server and forgets PostgreSQL. We eliminate this risk with **zero-DB unit tests** that inspect EF Core's internal `IMigrationsAssembly` and `IMigrator` services using a dummy connection string (neither `HasPendingModelChanges()` nor `GenerateScript()` opens a network connection):

```csharp
private static ServiceProvider CreateServices(string provider)
{
    var services = new ServiceCollection();
    var config = new ConfigurationBuilder()
        .AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["DatabaseProvider"] = provider,
            ["ConnectionStrings:DefaultConnection"] =
                "Server=localhost;Database=DualProviderTest;Trusted_Connection=True;",
            ["ConnectionStrings:PostgresConnection"] =
                "Host=localhost;Database=DualProviderTest;Username=postgres;Password=postgres"
        })
        .Build();

    services.AddSingleton<IConfiguration>(config);
    services.AddAppDatabase(config);
    return services.BuildServiceProvider();
}

private static AppDbContext CreateContext(IServiceProvider services)
    => services.CreateScope().ServiceProvider.GetRequiredService<AppDbContext>();

[Fact]
public void PostgreSql_DiscoversOnlyItsOwnMigrations_AndHasNoPendingChanges()
{
    using var services = CreateServices("PostgreSql");
    using var context = CreateContext(services);
    var migrations = context.GetService<IMigrationsAssembly>();

    Assert.Equal("MyApp.Migrations.PostgreSql", migrations.Assembly.GetName().Name);
    Assert.NotEmpty(migrations.Migrations);
    Assert.False(context.Database.HasPendingModelChanges());
}

[Fact]
public void SqlServer_HasNoPendingChanges()
{
    using var services = CreateServices("SqlServer");
    using var context = CreateContext(services);

    Assert.False(context.Database.HasPendingModelChanges());
}

[Fact]
public void PostgreSql_MigrationScriptUsesNativeTypes_AndNoSqlServerLeaks()
{
    using var services = CreateServices("PostgreSql");
    using var context = CreateContext(services);
    var script = context.GetService<IMigrator>().GenerateScript();

    Assert.Contains("uuid", script);
    Assert.Contains("timestamp with time zone", script);
    Assert.Contains("WHERE \"ProcessedOn\" IS NULL", script);

    // Ensure no SQL Server types or bracketed identifiers leaked
    Assert.DoesNotContain("uniqueidentifier", script);
    Assert.DoesNotContain("nvarchar", script);
    Assert.DoesNotContain("datetime2", script);
    Assert.DoesNotContain("[ProcessedOn]", script);
    Assert.DoesNotContain("\"xmin\" xid", script);
}
```

### What This Catches Immediately in `dotnet test`
1. **Forgotten second migration**: `HasPendingModelChanges()` returns `true` for whichever provider was skipped.
2. **Wrong `DatabaseProvider` used during `ef migrations add`**: `GenerateScript()` catches leaked `nvarchar`/`uniqueidentifier` types or broken `xmin` columns.
3. **Assembly misconfiguration**: `IMigrationsAssembly` check confirms each provider only discovers its own migration history.

---

## 8. Comparison With Microsoft's Official EF Core Documentation

Microsoft's official documentation covers multi-provider migrations across two pages:
- [Migrations with Multiple Providers — EF Core](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/providers)
- [Using a Separate Migrations Project — EF Core](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/projects)

### What Microsoft Officially Documents
Microsoft outlines two main approaches:
1. **Multiple Context Types (Microsoft's default recommendation for simple apps)**: Subclass your `DbContext` once per provider (`SqlServerBlogContext`, `SqliteBlogContext`), override `OnConfiguring`, and pass `--context <ProviderContext> --output-dir Migrations/<Provider>` to `dotnet ef`.
2. **One Context Type with Separate Migrations Projects**: Keep a single `DbContext`, create a separate class library per provider's migrations, pass `MigrationsAssembly(...)` at runtime, and supply `IDesignTimeDbContextFactory<T>` with `--project` / `--startup-project` arguments.

### Where Official Docs Stop vs. What This Pattern Adds

| Topic | Microsoft Official Docs | This Production Pattern |
|---|---|---|
| **Context Inheritance** | Recommends subclassing `DbContext` per provider | Keeps **one concrete `AppDbContext`** everywhere (DI, factories, repositories, tests) |
| **CLI Provider Switching** | Passing custom `--` args or editing config | `IDesignTimeDbContextFactory` reads `AddEnvironmentVariables()` (`DatabaseProvider=PostgreSql`) |
| **Concurrency Tokens (`rowversion` vs `xmin`)** | Not covered | Explicitly ignores `byte[] RowVersion` and maps `Property<uint>("xmin").IsRowVersion()` when `Database.IsNpgsql()` |
| **Filtered Index Quoting** | Not covered | Branches `HasFilter` (`[Col]` vs `"Col"`) via `Database.IsNpgsql()` |
| **Case Sensitivity & Defaults** | General note only | Enforces C# default initializers (no SQL `GETUTCDATE()`) and explicit `.ToLowerInvariant()` normalization |
| **Row-Level Locking** | Not covered | Branches `FromSqlInterpolated` between `WITH (UPDLOCK, READPAST, ROWLOCK)` and `FOR UPDATE SKIP LOCKED` |
| **Drift Prevention** | Manual discipline | Automated **zero-DB unit tests** (`HasPendingModelChanges()` + `IMigrator.GenerateScript()` DDL assertions) |

In short: Microsoft's official docs explain the **structural plumbing** of separate migration assemblies, while this pattern provides the **production guardrails** needed to keep SQL Server and PostgreSQL truly interchangeable in real-world applications.
