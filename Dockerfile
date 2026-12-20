# ==============================================================================
# Stage 1: Build Frontend SPA (React 19 + Vite + Tailwind CSS)
# ==============================================================================
FROM node:22-alpine AS client-build
WORKDIR /app

# Copy client dependency manifests
COPY App.client/package*.json ./

# Install dependencies using clean install
RUN npm ci

# Copy client source code
COPY App.client/ ./

# Build production assets (Vite bundle + sitemap & robots generation)
RUN npm run build

# ==============================================================================
# Stage 2: Build & Publish Backend (.NET 10 Web API)
# ==============================================================================
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copy project definition files for layer caching
COPY App.slnx ./
COPY App.Domain/App.Domain.csproj App.Domain/
COPY App.Application/App.Application.csproj App.Application/
COPY App.Infrastructure/App.Infrastructure.csproj App.Infrastructure/
COPY App.Migrations.PostgreSql/App.Migrations.PostgreSql.csproj App.Migrations.PostgreSql/
COPY App.Server/App.Server.csproj App.Server/
COPY App.client/App.client.esproj App.client/

# Restore dependencies
RUN dotnet restore App.Server/App.Server.csproj

# Copy full source trees
COPY App.Domain/ App.Domain/
COPY App.Application/ App.Application/
COPY App.Infrastructure/ App.Infrastructure/
COPY App.Migrations.PostgreSql/ App.Migrations.PostgreSql/
COPY App.Server/ App.Server/
COPY App.client/ App.client/

# Copy built frontend assets into client dist and server wwwroot
COPY --from=client-build /app/dist ./App.client/dist
COPY --from=client-build /app/dist ./App.Server/wwwroot

# Publish Release. Frontend already built in client-build; skip JS SDK's npm publish hook.
WORKDIR /src/App.Server
RUN dotnet publish App.Server.csproj -c Release -o /app/publish /p:UseAppHost=false /p:PublishCommand=echo

# ==============================================================================
# Stage 3: Production Runtime
# ==============================================================================
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# Install curl for container healthcheck
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

# Copy published application binaries & assets
COPY --from=build /app/publish .

# Create persistent storage directories with proper permissions for the non-root app user
RUN mkdir -p /app/DataProtection-Keys /app/wwwroot/uploads /app/App_Data/logs /app/App_Data/temp /app/StagingTemp \
    && chown -R $APP_UID:$APP_UID /app/DataProtection-Keys /app/wwwroot/uploads /app/App_Data /app/StagingTemp

USER $APP_UID

# Expose Kestrel HTTP port
EXPOSE 8080

# Environment defaults
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
ENV DOTNET_RUNNING_IN_CONTAINER=true

# Container Healthcheck via ASP.NET Core health check endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD curl -f http://localhost:8080/health || exit 1

ENTRYPOINT ["dotnet", "App.Server.dll"]
