# App.Migrations.PostgreSql

This project contains Entity Framework Core migrations compiled specifically for PostgreSQL using `Npgsql.EntityFrameworkCore.PostgreSQL`.

PostgreSQL uses the migrations and model snapshot in this project. SQL Server continues to use the existing migrations in `App.Infrastructure/Migrations`; do not rewrite those migrations or apply them to PostgreSQL.

`DatabaseBootstrap` selects the migration assembly when `DatabaseProvider=PostgreSql`. `App.Server` references this project so its DLL is included in Docker publish output.

## Adding Migrations

### PostgreSQL
```bash
dotnet ef migrations add <MigrationName> \
  --project App.Migrations.PostgreSql \
  --startup-project App.Server \
  --context ApplicationDbContext
```

### SQL Server
```bash
dotnet ef migrations add <MigrationName> \
  --project App.Infrastructure \
  --startup-project App.Server \
  --context ApplicationDbContext
```

## Running Migrations in Tests
Integration tests target an isolated test database (PostgreSQL in container or SQLite/In-Memory depending on profile). Run:
```bash
dotnet test App.Unit_Tests/App.Unit_Tests.csproj
```
