# 🏗️ Architecture & Component Guide: Structure, Usage & Reusability

**Project:** Enterprise Application Boilerplate (.NET 10 + React 19)  
**Target Audience:** Software Architects, Backend & Frontend Developers, Maintainers

---

## 1. High-Level System Architecture

App is engineered using the **Clean Architecture (Onion / Hexagonal Architecture)** model, designed to separate enterprise business rules from frameworks, databases, and UI implementations.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        App.client (Frontend)                          │
│               React 19 + Vite + Tailwind CSS + Zustand                 │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP / HTTPS (JSON) + SignalR (WSS)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                         App.Server (Web API)                          │
│        ASP.NET Core Minimal APIs + Middlewares + Bootstrappers         │
└───────────────────┬────────────────────────────────┬───────────────────┘
                    │                                │
                    ▼                                ▼
┌──────────────────────────────────────┐  ┌──────────────────────────────┐
│       App.Application (Core)         │  │ App.Infrastructure (Adapters│
│ Interfaces + DTOs + Contracts + Sec  │◄─┤ EF Core + Identity + Media   │
└───────────────────┬──────────────────┘  │ Workers + MailKit + S3/Azure │
                    │                     └──────────────┬───────────────┘
                    ▼                                    │
┌──────────────────────────────────────┐                 │
│         App.Domain (Enterprise)    │◄────────────────┘
│  Entities + Enums + Audit Contracts  │
└──────────────────────────────────────┘
```

### Architectural Principles & Layer Boundaries

| Layer | Project Name | Responsibilities | Dependencies |
|---|---|---|---|
| **Domain** | `App.Domain` | Enterprise entities, enums, domain interfaces (`ISoftDeletable`, `IAuditableEntity`), audit attributes, and system constants. Free of external framework dependencies. | *None (Pure C#)* |
| **Application** | `App.Application` | Abstract service interfaces (`IAuthService`, `IMediaService`, etc.), Data Transfer Objects (DTOs), cryptography utilities, custom exceptions, and permission catalogs. | `App.Domain` |
| **Infrastructure** | `App.Infrastructure` | Technical implementations: EF Core `ApplicationDbContext`, ASP.NET Core Identity stores, cloud storage adapters (S3, Azure Blob, Local), background workers, email dispatch, and database interceptors. | `App.Application`, `App.Domain` |
| **Server** | `App.Server` | HTTP host, Minimal API endpoint definitions, Serilog logging setup, rate-limiting policies, exception handlers, and SPA routing. | `App.Infrastructure`, `App.Application`, `App.Domain` |
| **Client** | `App.client` | Single Page Application (SPA) built with React 19, Vite, Tailwind CSS 4, Zustand stores, and i18next multilingual support. | *Browser Runtime* |

---

## 2. Core Subsystems & Components

### 2.1. Authentication, Identity & RBAC Subsystem

The identity subsystem provides stateful cookie-based session transport powered by stateless cryptographic JWT tokens.

```mermaid
sequenceDiagram
    autonumber
    actor User as Client Browser
    participant API as AuthEndpoints
    participant Auth as AuthService
    participant Id as UserManager / RoleManager
    participant DB as ApplicationDbContext

    User->>API: POST /api/auth/login (Email, Password)
    API->>Auth: LoginAsync(request)
    Auth->>Id: FindByEmailAsync & CheckPasswordAsync
    Id-->>Auth: Success
    Auth->>Id: GetRolesAsync & GetClaimsAsync (Permissions)
    Auth->>Auth: Generate Signed JWT with JTI & Permissions
    Auth->>User: Set-Cookie: access_token=JWT; HttpOnly; Secure; SameSite=Strict
    Auth-->>API: Return AuthResponseDto (User Info, Roles, Permissions)
    API-->>User: 200 OK
```

#### Key Elements & How They Work
1. **Token Transport (`AuthService.cs`):**  
   The JWT is stored in an `HttpOnly`, `Secure` cookie named `access_token`. This protects tokens from Cross-Site Scripting (XSS) attacks. For SignalR WebSocket connections where headers cannot be modified in standard browser APIs, the JWT is extracted from the `access_token` query parameter (`DependencyInjection.cs`).
2. **Token Invalidation & Blacklisting (`JwtBlacklist`):**  
   When a user logs out (`LogoutAsync`), the token's unique identifier (`jti`) is persisted to the `JwtBlacklists` table and cached in `IMemoryCache`. Every subsequent authenticated request validates that the incoming `jti` is not blacklisted (`DependencyInjection.cs`).
3. **Dynamic Permission Authorization (`PermissionAuthorizationHandler.cs`):**  
   Instead of hardcoded role checks, endpoints use granular permissions defined in `App.Application.Security.Permissions`. The authorization pipeline checks user permissions:
   - Evaluates whether the cached permission list in `IMemoryCache` for that user contains the required permission.
   - If uncached, resolves the user's roles and role claims (`ClaimType = "Permission"`), populates the cache for 5 minutes, and tracks the key for eviction.
4. **Cache Invalidation (`CacheInvalidator.cs`):**  
   Whenever an administrator updates a user's role (`UpdateUserRolesAsync`) or a role's permissions (`UpdateRolePermissionsAsync`), targeted cache eviction clears cached permissions instantly.

---

### 2.2. Media Engine Subsystem

The Media Engine is an asynchronous, multi-provider processing pipeline designed for uploading, converting, and serving media assets.

```mermaid
flowchart TD
    Client([Client Upload]) -->|Multipart Form| API[MediaEndpoints.MapPost]
    API -->|Validate Signatures & Size| StreamCheck{MIME & Magic Bytes}
    StreamCheck -->|Invalid| Reject[400 Bad Request]
    StreamCheck -->|Valid| Service[MediaCommandService.UploadFileAsync]
    Service -->|Enforce Quota| Quota[QuotaEnforcingStream]
    Quota -->|Write to Staging| Disk[StagingTemp/guid.tmp]
    Service -->|Insert Status: Processing| DB[(Database: MediaAssets)]
    Service -->|Enqueue Job| Queue[Channel: MediaQueue]
    Queue -->|Dequeue| Worker[MediaBackgroundWorker]
    Worker -->|Compress & Strip EXIF| ImageSharp[ImageCompressionHelper]
    ImageSharp -->|Save to Active Provider| Storage[(Storage: Local / S3 / Azure)]
    Storage -->|Update Status: Ready| DB
```

#### Key Elements & How They Work
1. **Multi-Storage Provider Abstraction (`IStorageProvider`):**  
   Provides uniform methods (`SaveFileAsync`, `DeleteFileAsync`, `GetFileStreamAsync`, `GetFileUrlAsync`) across three implementations:
   - `LocalStorageProvider`: Persists to `wwwroot/uploads/<context>/`.
   - `AzureBlobStorageProvider`: Persists to Azure Blob Storage containers with SAS URL generation.
   - `S3StorageProvider`: Persists to AWS S3, Cloudflare R2, or DigitalOcean Spaces via AWS SDK with pre-signed URLs.
2. **Runtime Storage Resolver (`StorageProviderResolver.cs`):**  
   Resolves the active storage provider dynamically based on the `ActiveProvider` record stored in `SystemSettings` (or falls back to `appsettings.json`).
3. **File Signature (Magic Byte) Inspection (`MediaEndpoints.cs` & `VisitorSubmissionEndpoints.cs`):**  
   Before processing, the first 8–12 bytes of incoming streams are inspected against known binary signatures (`JPEG`, `PNG`, `GIF`, `PDF`, `RIFF/WebP`, `DOC/DOCX`) to prevent extension-spoofing attacks.
4. **Stream Quota Enforcer (`QuotaEnforcingStream.cs`):**  
   Wraps non-seekable network streams to count bytes as they are read and immediately throws an exception if the stream exceeds the configured byte quota.
5. **Image Processing Pipeline (`ImageCompressionHelper.cs`):**  
   Utilizes SixLabors ImageSharp to:
   - Strip privacy-invasive EXIF and GPS geolocation metadata.
   - Resize large images proportionally down to `ImageMaxDimension` (default 1920px).
   - Re-encode the image to high-efficiency WebP format at 80% quality.
6. **Recovery & Sweeping Workers:**  
   - `MediaJobReconciler`: Runs once upon server boot to inspect `MediaAssets` stranded in `Processing` status and either re-enqueues them if the temporary file exists or marks them `Failed`.
   - `UnattachedMediaCleanupWorker`: Sweeps temporary visitor uploads older than 24 hours that were never attached to a completed submission.

---

### 2.3. Auditing & Transactional Outbox Subsystem

App incorporates a zero-latency, transactional Outbox pattern to capture full historical audit trails of entity mutations.

```mermaid
sequenceDiagram
    autonumber
    participant App as Application / Service
    participant Ctx as ApplicationDbContext
    participant Interceptor as AuditableEntityInterceptor
    participant DB as SQL Database
    participant Worker as AuditProcessingWorker

    App->>Ctx: Modify Entities (Add/Update/SoftDelete)
    App->>Ctx: SaveChangesAsync()
    Ctx->>Interceptor: SavingChangesAsync()
    Interceptor->>Interceptor: Detect Changes & Filter [Auditable] Entities
    Interceptor->>Interceptor: Sanitize Sensitive Fields (Passwords, Keys)
    Interceptor->>Ctx: Insert AuditOutboxMessage (Same Transaction!)
    Ctx->>DB: COMMIT Transaction (Business Data + Outbox Messages)
    DB-->>App: Success
    
    loop Every 5 seconds
        Worker->>DB: Poll Unprocessed AuditOutboxMessages
        Worker->>Worker: Deserialize JSON Payload
        Worker->>DB: INSERT AuditTrail & DELETE AuditOutboxMessage
    end
```

#### Key Elements & How They Work
1. **Declarative Auditing (`[Auditable]` & `[NotAuditable]`):**  
   Entities marked with `[Auditable(Category = ...)]` are intercepted by `AuditableEntityInterceptor`. Properties decorated with `[NotAuditable]` or listed in `AuditConstants.SensitiveFields` are automatically redacted before serialization.
2. **Two-Pass SaveChanges Interceptor (`AuditableEntityInterceptor.cs`):**  
   - **Pass 1:** Detects entities implementing `ISoftDeletable` marked for deletion, flips their state to `Modified`, and sets `IsDeleted = true`, `DeletedAt`, and `DeletedBy`.
   - **Pass 2:** Calculates previous values and modified values. Converts each entry into an `AuditOutboxMessage` record and adds it to the **same database transaction**.
3. **Outbox Polling Worker (`AuditProcessingWorker.cs`):**  
   Polls pending outbox messages in configurable batches (`AuditWorker:BatchSize`), deserializes their payload into an immutable `AuditTrail` record, commits the audit trail to the database, and removes the processed outbox row.
4. **Audit Exploration Service (`ServerAuditService.cs`):**  
   Provides search, pagination, table listing, and history exploration endpoints (`/api/audits/search`, `/api/audits/history/{table}/{id}`).

---

### 2.4. Real-Time Notification Subsystem

The notification subsystem delivers persistent in-app notifications and real-time push alerts via SignalR.

```mermaid
flowchart LR
    Trigger([Business Event]) --> Service[NotificationService.NotifyAsync]
    Service -->|Insert Notification| DB[(Database: Notifications)]
    Service -->|Write ID to Channel| Queue[Channel: NotificationDispatchQueue]
    Queue -->|Read ID| Worker[NotificationBackgroundWorker]
    Worker -->|Fetch DTO| DB
    Worker -->|Push to User| Hub[SignalR NotificationHub]
    Hub -->|WebSocket Event| Client([Frontend: useNotificationSignalR])
```

#### Key Elements & How They Work
1. **Persistent Records (`Notification.cs`):**  
   Every notification is stored in the database with `RecipientUserId`, `Title`, `Message`, `Type`, `Data` (JSON metadata), `CreatedAt`, and `ReadAt`.
2. **Channel Dispatch (`NotificationDispatchQueue.cs`):**  
   An in-memory .NET `Channel<Guid>` delivers notification IDs to a singleton consumer without holding up the calling HTTP request.
3. **Background Dispatch Worker (`NotificationBackgroundWorker.cs`):**  
   Runs an asynchronous loop constrained by a `SemaphoreSlim(10)` concurrency throttler. Resolves the notification DTO and invokes `_hubContext.Clients.User(recipientId).SendAsync("ReceiveNotification", dto)`.
4. **SignalR User Mapping (`SubOrNameIdentifierUserIdProvider.cs`):**  
   Maps incoming WebSocket connections to user accounts by inspecting the JWT's `sub` or `ClaimTypes.NameIdentifier` claim.
5. **Frontend Reactive Store (`useNotificationStore.ts` & `useNotificationSignalR.ts`):**  
   Manages notification lists, unread counters, optimistic read state toggles, and maintains automated WebSocket reconnections.

---

### 2.5. Visitor Submissions & Inquiries Subsystem

Manages public inquiries, tour requests, and job applications submitted through the landing page.

#### Finite State Machine (`VisitorSubmissionService.cs`)
Submissions adhere to strict lifecycle transitions enforced in `UpdateStatusAsync`:

```
                 ┌───────────────┐
                 │    Pending    │
                 └───────┬───────┘
                         │
         ┌───────────────┼───────────────┐
         ▼               ▼               ▼
   ┌───────────┐   ┌───────────┐   ┌───────────┐
   │ Contacted │◄─►│ Scheduled │   │ Archived  │
   └─────┬─────┘   └─────┬─────┘   └─────▲─────┘
         │               │               │
         └───────┬───────┘               │
                 ▼                       │
          ┌─────────────┐                │
          │  Completed  │────────────────┘
          └─────────────┘
```

- **Spam / Rejection:** Submissions can be transitioned from any state directly to `Archived`.
- **Restoration:** An `Archived` submission can only transition back to `Pending`.
- **Admin Alerting:** When a visitor submits a form, `NotifyAdminUsersAsync` queries all users holding the `Permissions.VisitorSubmissions.View` permission and dispatches real-time in-app notifications to each admin.

---

### 2.6. Frontend Architecture (`App.client`)

The frontend is organized according to a **Feature-First Architecture** inside `App.client/src/`:

```text
src/
├── api/                     # Axios instance & global response interceptors
├── components/              # Shared UI components (Layout, Navbar, Footer, UI primitives)
│   ├── guards/              # ProtectedRoute & GuestRoute navigation guards
│   └── ui/                  # Shadcn UI primitives (Button, Dialog, Input, Table, Badge)
├── constants/               # Global enumerations & static lookup tables
├── features/                # Feature-first modular vertical slices
│   ├── audit/               # Audit service & query models
│   ├── authentication/      # Auth API, AuthStore (Zustand), forms, login/register
│   ├── media/               # Media select dialogs, uploaders, helpers
│   ├── notifications/       # SignalR hook, NotificationStore, inbox cards
│   ├── settings/            # System settings API
│   ├── users/               # User & Role management APIs, custom hooks
│   └── VisitorSubmissions/  # Inquiries store, dialogs, submission service
├── lib/                     # Utilities (i18n, SEO helmet config, Tailwind merge)
├── locales/                 # Internationalization dictionaries (ar.json, fr.json, en.json)
├── Pages/                   # Route-level page views (Home, Auth, VisitorSubmissions, Users)
├── router/                  # AppRouter & route definitions
├── stores/                  # Global Zustand stores (DebugStore, DialogStore, LanguageStore)
└── utils/                   # Date manipulation & formatting helpers
```

#### State Management Philosophy
- **Zustand** is used for all client-side state. Each vertical slice owns its dedicated store (`useAuthStore`, `useNotificationStore`, `useVisitorSubmissionStore`).
- **Axios Interceptor (`axiosInterceptor.ts`):** Automatically attaches credentials (`withCredentials: true`), logs API operations to `useDebugStore`, extracts RFC 7807 ProblemDetails messages, and handles 401 redirect logic.

---

## 3. Developer Reusability Guide

### 3.1. How to Create an Audited Entity

To add a new entity that is automatically audited, soft-deleted, and timestamped:

```csharp
using App.Domain.Auditing;
using App.Domain.Entities;
using App.Domain.Interfaces;

namespace App.Domain.Entities
{
    [Auditable(DisplayName = "Client Contract", Category = AuditCategory.DataChange)]
    public class ClientContract : BaseEntity, IAuditableEntity, ISoftDeletable
    {
        public string ContractNumber { get; set; } = string.Empty;
        public decimal TotalAmount { get; set; }

        [NotAuditable] // Exclude sensitive or binary data from audit payloads
        public string InternalSignatureHash { get; set; } = string.Empty;

        // IAuditableEntity fields (populated automatically by interceptor)
        public DateTime CreatedAt { get; set; }
        public Guid? CreatedBy { get; set; }
        public DateTime? LastModifiedAt { get; set; }
        public Guid? LastModifiedBy { get; set; }

        // ISoftDeletable fields (handled automatically by interceptor)
        public bool IsDeleted { get; set; }
        public DateTime? DeletedAt { get; set; }
        public Guid? DeletedBy { get; set; }
    }
}
```

Register the entity in `ApplicationDbContext.cs`:
```csharp
public virtual DbSet<ClientContract> ClientContracts { get; set; }
```

That's it! When you call `_repository.DeleteAsync(id)` or modify properties, the `AuditableEntityInterceptor` will automatically:
1. Intercept hard deletes and convert them to soft deletes (`IsDeleted = true`).
2. Populate `CreatedAt` / `LastModifiedAt` with `DateTime.UtcNow`.
3. Capture old vs. new values and emit an `AuditOutboxMessage`.

---

### 3.2. How to Upload and Attach Media to an Entity

To integrate media uploading into a service:

```csharp
public class ContractService
{
    private readonly IMediaCommandService _mediaCommandService;
    private readonly IRepository<ClientContract> _contractRepo;

    public ContractService(IMediaCommandService mediaCommandService, IRepository<ClientContract> contractRepo)
    {
        _mediaCommandService = mediaCommandService;
        _contractRepo = contractRepo;
    }

    public async Task AttachDocumentAsync(Guid contractId, Stream fileStream, string fileName, string contentType, CancellationToken ct)
    {
        // 1. Upload to the media engine using a specific module context
        var mediaAsset = await _mediaCommandService.UploadFileAsync(
            fileStream: fileStream,
            fileName: fileName,
            contentType: contentType,
            moduleContext: "Contracts",
            ct: ct
        );

        // 2. Link the MediaAsset ID to your entity
        var contract = await _contractRepo.GetByIdAsync(contractId, ct);
        // contract.DocumentMediaAssetId = mediaAsset.Id;
        await _contractRepo.SaveChangesAsync(ct);
    }
}
```

---

### 3.3. How to Dispatch Real-Time Notifications

To notify any user in the system:

```csharp
public class PaymentService
{
    private readonly INotificationService _notificationService;

    public PaymentService(INotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    public async Task ProcessPaymentAsync(Guid recipientUserId, decimal amount, CancellationToken ct)
    {
        var request = new NotificationRequest(
            RecipientUserId: recipientUserId,
            Type: "PaymentReceived",
            Title: "Paiement Confirmé",
            Message: $"Nous avons reçu votre règlement de {amount:N2} DZD.",
            Data: "{\"actionUrl\": \"/invoices\"}",
            ExpiresAt: DateTime.UtcNow.AddDays(30)
        );

        // Dispatches to database and SignalR queue asynchronously
        await _notificationService.NotifyAsync(request, ct);
    }
}
```

---

### 3.4. How to Create and Register a New Minimal API Endpoint Group

1. Create a static class in `App.Server/Endpoints/`:

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using App.Application.Security;

namespace App.Server.Endpoints
{
    public static class ContractEndpoints
    {
        public static void MapContractEndpoints(this IEndpointRouteBuilder routes)
        {
            var group = routes.MapGroup("/api/contracts")
                              .RequireAuthorization()
                              .RequireRateLimiting("writeOnly")
                              .WithTags("Contracts");

            group.MapGet("/{id:guid}", async (Guid id, CancellationToken ct) =>
            {
                return Results.Ok();
            })
            .WithName("GetContractById")
            .RequireAuthorization("Permissions.Contracts.View");
        }
    }
}
```

2. Register the group in [EndpointBootstrap.cs](../App.Server/Bootstraps/EndpointBootstrap.cs#L14-L27):

```csharp
public static void MapApplicationEndpoints(this IEndpointRouteBuilder app)
{
    ...
    app.MapContractEndpoints();
}
```

---

### 3.5. How to Consume Backend Endpoints in the Frontend

1. **Define TypeScript Types (`types/contract.types.ts`):**
```typescript
export interface Contract {
    id: string;
    contractNumber: string;
    totalAmount: number;
    createdAt: string;
}
```

2. **Create API Service (`features/contracts/services/contractService.ts`):**
```typescript
import apiClient from '@/api/axiosInterceptor';
import type { Contract } from '../types/contract.types';

export const contractService = {
    getById: async (id: string): Promise<Contract> => {
        const response = await apiClient.get<Contract>(`/contracts/${id}`);
        return response.data;
    },
};
```

3. **Create Zustand Store (`features/contracts/stores/contractStore.ts`):**
```typescript
import { create } from 'zustand';
import { contractService } from '../services/contractService';
import type { Contract } from '../types/contract.types';

interface ContractState {
    currentContract: Contract | null;
    isLoading: boolean;
    fetchContract: (id: string) => Promise<void>;
}

export const useContractStore = create<ContractState>((set) => ({
    currentContract: null,
    isLoading: false,

    fetchContract: async (id: string) => {
        set({ isLoading: true });
        try {
            const data = await contractService.getById(id);
            set({ currentContract: data, isLoading: false });
        } catch (error) {
            set({ isLoading: false });
            throw error;
        }
    },
}));
```

4. **Consume in Component (`Pages/Contracts/ContractDetailPage.tsx`):**
```tsx
import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useContractStore } from '@/features/contracts/stores/contractStore';

export const ContractDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const { currentContract, isLoading, fetchContract } = useContractStore();

    useEffect(() => {
        if (id) fetchContract(id);
    }, [id, fetchContract]);

    if (isLoading) return <div>Chargement...</div>;
    if (!currentContract) return <div>Contrat introuvable.</div>;

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold">{currentContract.contractNumber}</h1>
            <p>Montant: {currentContract.totalAmount} DZD</p>
        </div>
    );
};
```

---

## 4. Internationalization (i18n) Architecture

The application supports **French (primary showcase language)**, **Arabic (RTL)**, and **English**.

- Configured in [i18next.ts](../App.client/src/lib/i18next.ts).
- Language dictionaries located in [App.client/src/locales/](../App.client/src/locales/) (`en.json`, `fr.json`, `ar.json`), verified with `0` parity gaps and `0` missing static keys.
- Dynamic directional switching handled via document attribute `dir="rtl"` when Arabic is active, paired with Tailwind CSS logical properties (`ps-`, `pe-`, `ms-`, `me-`, `text-start`).
- Use `const { t } = useTranslation();` inside UI components (or `i18n.t(...)` in non-React modules like [seo.config.ts](../App.client/src/lib/seo.config.ts)).

---

## 5. Enterprise Showcase, Agnostic Catalog & Variants Subsystem

The **Enterprise Showcase & Catalog** vertical slice powers the platform's public product/solution showcase and administrative inventory management: managing catalog items, configurable variants/editions, technical specifications, image galleries, promotional badges, and multilingual JSON translations.

### 5.1. Subsystem Architecture Overview

```mermaid
graph TD
    subgraph Client["App.client (React 19)"]
        PublicCatalog["CatalogPage (/catalog)"]
        ShowcasePage["CatalogDetailsPage (/catalog/:id)"]
        AdminMgmt["CatalogManagementPage (/admin/catalog)"]
        Store["useCatalogStore (Zustand)"]
        API["catalogAPI.ts (Axios)"]
    end

    subgraph Server["App.Server (Minimal APIs)"]
        PubEndpoints["/api/public/catalog (Public Group)"]
        AdmEndpoints["/api/admin/catalog (Admin Group)"]
    end

    subgraph Core["App.Application & Domain"]
        Service["CatalogItemService : ICatalogItemService"]
        DTOs["CatalogItemDisplayDto / ItemVariantDto"]
        EntityItem["CatalogItem (Entity)"]
        EntityVariant["ItemVariant (Entity)"]
    end

    subgraph Database["PostgreSQL / SQL Server (EF Core 10)"]
        TableItem["CatalogItems (Table + JSON columns)"]
        TableVariant["ItemVariants (Table)"]
        TableMedia["MediaAssets (Images & Factsheets)"]
    end

    PublicCatalog -->|fetch catalog| API
    ShowcasePage -->|fetch details by id or slug| API
    AdminMgmt -->|CRUD operations| Store
    Store --> API

    API -->|Anonymous GET| PubEndpoints
    API -->|Bearer JWT CRUD| AdmEndpoints

    PubEndpoints --> Service
    AdmEndpoints --> Service

    Service --> DTOs
    Service --> EntityItem
    Service --> EntityVariant

    EntityItem --> TableItem
    EntityVariant --> TableVariant
    EntityItem -.->|Foreign Key| TableMedia
    EntityVariant -.->|Foreign Key| TableMedia
```

---

### 5.2. Domain Models & Entity Relationships

The subsystem is modeled in [App.Domain/Entities/Catalog/](../App.Domain/Entities/Catalog/) with two primary entities (`CatalogItem`, `ItemVariant`) and embedded JSON value object hierarchies:

```mermaid
erDiagram
    CatalogItem ||--o{ ItemVariant : "has 0..N variants"
    CatalogItem ||--o| MediaAsset : "HeroImage (1:1 optional)"
    CatalogItem ||--o{ ProjectStat : "owns JSON stats"
    CatalogItem ||--|| ProjectVision : "owns JSON overview"
    CatalogItem ||--|| ProjectMaterials : "owns JSON specs"
    ItemVariant ||--o| MediaAsset : "CoverImage (1:1 optional)"
    ItemVariant ||--o| MediaAsset : "Factsheet (1:1 optional)"

    CatalogItem {
        guid Id PK
        string Name
        string Slug "Unique SEO slug"
        string Developer "Subtitle / Tagline"
        string Location "Category / Segment"
        string Status "Available | InDevelopment | Reserved | Archived"
        string ShortDescription
        string TranslationsJson "EN/FR/AR searchable JSON"
        guid HeroImageMediaAssetId FK
        list_guid GalleryMediaAssetIds "JSON array"
        bool IsFeatured
        bool IsActive
    }

    ItemVariant {
        guid Id PK
        guid CatalogItemId FK
        string Level "Tier level"
        string Typology "Code / Edition"
        string Title
        string SurfaceHabitable "Capacity / Metric"
        decimal Price
        decimal OriginalPrice
        bool HasDiscount
        string DiscountText
        string Status
        string TranslationsJson "EN/FR/AR localized fields"
        bool IsFeatured
        guid CoverImageMediaAssetId FK
        guid BlueprintMediaAssetId FK
        bool IsActive
    }
```

#### Complex Types Mapped via EF Core JSON Columns (`ToJson()`)

Instead of maintaining fragile auxiliary join tables for descriptive showcase sections, `CatalogItem` leverages EF Core JSON columns in [CatalogItemConfiguration.cs](../App.Infrastructure/Persistence/Configurations/CatalogItemConfiguration.cs):

1. **`Stats` (`List<ProjectStat>`):** Embedded JSON array of KPI highlights.
2. **`Vision` (`ProjectVision`):** Embedded JSON object containing overview headline, narrative paragraphs, executive quote/author, and gallery images.
3. **`Materials` (`ProjectMaterials`):** Embedded JSON technical specifications and engineering highlights.
4. **`TranslationsJson`:** Serialized with `JavaScriptEncoder.UnsafeRelaxedJsonEscaping` so UTF-8 Arabic and accented French characters remain directly searchable in SQL `Like`/`ILike` queries.

---

### 5.3. Application & Server Endpoints

Endpoints are grouped into public and administrative Minimal API groups in [CatalogEndpoints.cs](../App.Server/Endpoints/CatalogEndpoints.cs):

#### 1. Public Catalog API (`/api/public/catalog` — `.AllowAnonymous()`)

| Method | Endpoint | Description | Query Parameters | Response |
|---|---|---|---|---|
| `GET` | `/api/public/catalog/items` | Paginated public catalog | `location`, `typology`, `status`, `search`, `page`, `pageSize` | `PagedResult<CatalogItemSummaryDto>` |
| `GET` | `/api/public/catalog/items/{identifier}` | Full showcase details by GUID or SEO slug | *None* | `CatalogItemDisplayDto` |
| `GET` | `/api/public/catalog/featured-items` | Featured showcase items for landing page | `limit` (default: 6) | `List<CatalogItemSummaryDto>` |
| `GET` | `/api/public/catalog/filter-options` | Distinct active categories, tiers, and statuses | *None* | `CatalogFilterOptionsDto` |
| `GET` | `/api/public/catalog/variants` | Highlighted item variants for comparison | `limit` | `List<VariantCardDto>` |

#### 2. Administrative Management API (`/api/admin/catalog` — `.RequireAuthorization()`)

| Method | Endpoint | Required Permission | Description |
|---|---|---|---|
| `GET` | `/api/admin/catalog` | `Permissions.Catalog.View` | Paginated admin catalog table with variant counts |
| `GET` | `/api/admin/catalog/{id:guid}` | `Permissions.Catalog.View` | Administrative item detail with full translations |
| `POST` | `/api/admin/catalog` | `Permissions.Catalog.Create` | Create a new catalog item |
| `PUT` | `/api/admin/catalog/{id:guid}` | `Permissions.Catalog.Edit` | Update item specifications, translations, and media |
| `DELETE` | `/api/admin/catalog/{id:guid}` | `Permissions.Catalog.Delete` | Soft-delete / archive an item and its variants |
| `POST` | `/api/admin/catalog/variants` | `Permissions.Catalog.Edit` | Add a configurable variant/edition to an item |
| `PUT` | `/api/admin/catalog/variants/{id:guid}` | `Permissions.Catalog.Edit` | Update a variant's pricing, promo badge, and specs |
| `DELETE` | `/api/admin/catalog/variants/{id:guid}` | `Permissions.Catalog.Edit` | Remove a variant |

---

### 5.4. Frontend Client Architecture (`App.client`)

- **Public Showcase (`CatalogPage.tsx`, `CatalogDetailsPage.tsx`)**:
  - `CatalogPage` (`/catalog`) renders searchable, filterable grid/list cards where **the entire card is clickable** and navigates to `/catalog/:slug` (or `/catalog/:id`), while preserving interactive action buttons (e.g., Quick Inquiry) without nested link conflicts.
  - `CatalogDetailsPage` (`/catalog/:id`) renders responsive hero media (`srcset` across `360w`/`640w`/`960w`/`1440w`), breadcrumbs, architecture overview, lightbox gallery, technical specification cards, selectable variant cards, a direct inquiry form pre-filled with the selected variant, and SEO topic chips.
- **Backoffice Management (`CatalogManagementPage.tsx`)**:
  - Full CRUD table with language-aware modal tabs (`ActiveLanguageTabs` for EN/FR/AR), SEO slug/keyword editor, promotional badge toggles, and `VariantPricingEditor.tsx` for variant pricing and discount calculation.
- **State & API (`features/catalog/`)**:
  - [catalogAPI.ts](../App.client/src/features/catalog/api/catalogAPI.ts) wraps public and admin Axios calls with `X-App-Language` propagation.
  - [useCatalogStore.ts](../App.client/src/features/catalog/stores/useCatalogStore.ts) manages catalog items, loading states, and cache updates.

---

### 5.5. Developer Guide: How to Extend & Reuse

1. **Consuming the Public Catalog:**
   ```tsx
   import { CatalogService } from '@/features/catalog/api/catalogAPI';
   const res = await CatalogService.getPublicCatalog({ pageSize: 6 });
   ```
2. **Adding Custom JSON Specifications:**
   Because `Vision`, `Materials`, and `Stats` are stored as EF Core JSON columns (`ToJson()`), adding new specification fields in `App.Domain`, `App.Application` DTOs, `CatalogItemService.cs`, and `CatalogDetailsPage.tsx` requires **zero database schema migrations**.

---

## 6. Multilingual Architecture & RTL Subsystem

App implements enterprise internationalization supporting **French (primary default)**, **English**, and **Arabic (Right-to-Left)**.

```mermaid
flowchart LR
    User([User Language Selection]) --> Toggle[LanguageToggle.tsx]
    Toggle --> Store[language.store.ts]
    Store --> I18n[i18next Engine]
    Store --> DOM[document.documentElement.dir]
    I18n --> UI[React Components via useTranslation]
```

### 6.1. Technical Design
1. **Core Configuration (`src/lib/i18next.ts`):**
   - Configured with `initialLang = 'fr'` and `fallbackLng = 'fr'`.
   - Bundles synchronized translation files: `fr.json`, `en.json`, `ar.json`.
   - Uses `react-i18next` with `initReactI18next`.
2. **State & Directionality Management (`src/stores/language.store.ts`):**
   - Zustand store tracking active language (`language: 'fr'`) and layout direction (`direction: 'ltr' | 'rtl'`).
   - Automatically sets `document.documentElement.dir = direction` and `document.documentElement.lang = language` upon state change.
   - Persists user language preference to `localStorage`.
3. **Tailwind Logical Properties & RTL Layout:**
   - Client styling uses Tailwind CSS logical properties (such as `ms-`, `me-`, `start-`, `end-`) and `dir="rtl"` cascading selectors to ensure symmetrical inversion when Arabic is active.

---

## 7. SEO Architecture & Search Engine Discoverability

The platform includes an automated Search Engine Optimization suite built for high organic search rankings in Algerian and international real estate markets.

```mermaid
flowchart TD
    Page[Page Component e.g. BuildingDetailsPage] --> Helmet[SeoHelmet.tsx]
    Config[seo.config.ts] --> Helmet
    Helmet --> MetaTags[Meta Title, Description, Canonical]
    Helmet --> OpenGraph[og:title, og:image, og:url]
    Helmet --> Twitter[twitter:card, twitter:image]
    Helmet --> Schema[Schema.org Product / Organization / Offer JSON-LD]
    Build[npm run build] --> Sitemap[generate-sitemap.ts]
    Sitemap --> DistFiles[dist/sitemap.xml & dist/robots.txt]
```

### 7.1. Components & Capabilities
1. **Unified Configuration (`src/lib/seo.config.ts`):**
   - Provides canonical base URLs, defaults, and page-specific generators (`home`, `catalog`, `catalogDetails`, `about`, `actualites`, `contact`).
   - Emits Schema.org structured data (`Organization`, `Product`/`Offer` catalog items, `BreadcrumbList`, and `NewsArticle`).
2. **Dynamic Header Injection (`SeoHelmet.tsx`):**
   - Utilizes `react-helmet-async` to inject reactive `<title>`, `<meta>`, and `<script type="application/ld+json">` nodes dynamically as routes change.
   - Provides fallback OpenGraph images (`/logo.svg`).
3. **Automated Sitemap Generation (`scripts/generate-sitemap.ts`):**
   - Executed as an automated `postbuild` script via `tsx`.
   - Crawls all public routes (`/`, `/catalog`, `/about`, `/actualites`, `/contact`) with change frequencies and priorities.
   - Emits valid XML `dist/sitemap.xml` and compliant `dist/robots.txt`.

---

## 8. Dynamic Site Content & Administrative Control Pipeline

To allow non-developer marketing personnel to manage showroom coordinates, legal notices, hero headlines, and regional expansion data without modifying code:

```mermaid
flowchart LR
    Admin([Administrator]) --> Panel[SiteContentControlPanel.tsx]
    Panel --> PUT[/api/settings/site-settings]
    PUT --> Service[SystemSettingsService]
    Service --> Cache[(IMemoryCache Eviction)]
    Service --> DB[(Database Settings Table)]
    PublicVisitor([Public Visitor]) --> Hook[useSiteSettings.ts]
    Hook --> GET[/api/public/site-settings]
    GET --> Service
```

### 8.1. Architecture Elements
1. **Backend Service (`ISystemSettingsService` / `SystemSettingsService.cs`):**
   - Stores key-value entries with group categorization (`General`, `Contact`, `Hero`, `Locations`).
   - Implements bulk update transactions and automatic in-memory cache eviction upon modification.
2. **Frontend Consumer (`useSiteSettings.ts`):**
   - Fetches site settings with memory caching and graceful fallback to static defaults in `src/constants/content.ts`.
   - Exposes strongly-typed accessors: `contactInfo`, `heroInfo`, `locationsInfo`, `aboutInfo`.
3. **Admin Interface (`SiteContentControlPanel.tsx`):**
   - Embedded inside `AppSettingsPage` (`/admin/settings`) with dedicated tabs for Company Info, Hero Slogans, Regional Implantations, Updates/News articles, About narrative, and SEO metadata.

---

## 9. Hardened Enterprise Subsystems (Passkeys, Tamper-Evident Ledgers, Image Pipeline & Theme Hub)

### 9.1. FIDO2 / WebAuthn Hardware Passkeys (`UserHardwareKey`)
- **Backend (`WebAuthnService.cs` & `AuthEndpoints.cs`)**: Supports registration (`/api/auth/webauthn/register/options`, `/api/auth/webauthn/register/complete`), key management (`GET/DELETE /api/auth/webauthn/keys`), passwordless login (`/api/auth/webauthn/login/options`, `/api/auth/webauthn/login/complete`), and 2FA challenge completion (`/api/auth/webauthn/2fa/complete`).
- **Frontend (`HardwareSecurityKeyCard.tsx` & `LoginPage.tsx`)**: Allows users to register platform authenticators (Windows Hello, Touch ID, YubiKey) from `/profile` and sign in via Passkey directly on `/login` or as a 2FA factor.

### 9.2. SHA-256 Tamper-Evident Security & Data Ledgers
- **Dual Ledgers (`AuditEndpoints.cs` & `AdminAuditLogsPage.tsx`)**:
  - **Security Ledger (`SecurityLedgerSubTab.tsx`)**: Captures authentication, 2FA, passkey, session revocation, and role-change events with sequential SHA-256 hash chaining (`/api/audits/security-ledger/verify`).
  - **Data Ledger (`DataLedgerSubTab.tsx`)**: Captures entity diffs via `AuditableEntityInterceptor` and `AuditOutboxMessage`, with integrity verification (`/api/audits/data-ledger/verify`) and dry-run/confirmed purge (`AuditPurgeModal.tsx`).

### 9.3. Lighthouse 100/100 Image Optimization Pipeline
- **Default Compression Profile (`ImageCompressionHelper.cs`)**: Automatically orients images, strips EXIF/GPS metadata, and compresses to **WebP (`Quality = 78`, `MaxWidth = 1600`, `MaxHeight = 1200`, `bestQuality` preset)** via `MediaPipelineConfigPanel.tsx`.
- **Responsive Delivery & Caching**: `mediaUrl.ts` generates `360w`/`640w`/`960w`/`1440w` `srcset` candidates, and `MediaEndpoints.cs` serves immutable assets with long-lived `Cache-Control` headers.

### 9.4. Unified Enterprise Settings & Dynamic White-Label Theme Hub
- **7-Pillar Governance (`AppSettingsPage.tsx` at `/admin/settings`)**: Centralizes Branding & Themes, Company & Legal Profile, Regional & Localization, Media & Cloud Storage (`Local` / `Azure Blob` / `S3 / R2` with live test diagnostics), Security & Session Policies, Notification Gateways, and Public Vitrine Content.
- **Zero-FOUC Theme Hydration**: Five curated architectural presets (`onyx`, `slate`, `emerald`, `champagne`, `sapphire`) plus custom hex overrides are persisted via `/api/settings/theme` and hydrated into `:root`/`.dark` CSS variables before React paints.


