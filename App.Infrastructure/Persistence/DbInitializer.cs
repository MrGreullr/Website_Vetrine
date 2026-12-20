using App.Application.Security;
using App.Domain.Entities;
using App.Domain.Entities.Catalog;
using App.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Security.Claims;

namespace App.Infrastructure.Persistence
{
    public static class DbInitializer
    {
        public static async Task SeedAsync(
            ApplicationDbContext context,
            UserManager<ApplicationUser> userManager,
            RoleManager<ApplicationRole> roleManager,
            IConfiguration? configuration = null,
            ILogger? logger = null)
        {
            var strategy = context.Database.CreateExecutionStrategy();
            await strategy.ExecuteAsync(async () =>
            {
                using var transaction = context.Database.IsRelational()
                    ? await context.Database.BeginTransactionAsync()
                    : null;
                try
                {
                    await SeedRolesAsync(roleManager);
                    await SeedAdminUserAsync(userManager, context, configuration, logger);
                    await SeedSiteSettingsAndFeaturedProjectAsync(context, configuration, logger);

                    if (transaction != null) await transaction.CommitAsync();
                }
                catch
                {
                    if (transaction != null) await transaction.RollbackAsync();
                    throw;
                }
            });
        }

        /// <summary>
        /// Baseline permissions every registered user needs to interact with the app.
        /// </summary>
        private static readonly string[] UserRoleBaselinePermissions =
        {
            Permissions.Notifications.View,
            Permissions.Notifications.Edit,
            Permissions.Notifications.Delete,
            Permissions.Media.View
        };

        /// <summary>
        /// Baseline permissions for Moderator users who manage submissions and projects.
        /// </summary>
        private static readonly string[] ModeratorRoleBaselinePermissions =
        {
            Permissions.VisitorSubmissions.View,
            Permissions.VisitorSubmissions.Edit,
            Permissions.Catalog.View,
            Permissions.Catalog.Edit,
            Permissions.Media.View,
            Permissions.Notifications.View
        };

        public static async Task UpdateAsync(
            ApplicationDbContext context,
            UserManager<ApplicationUser> userManager,
            RoleManager<ApplicationRole> roleManager,
            IConfiguration? configuration = null,
            ILogger? logger = null)
        {
            var strategy = context.Database.CreateExecutionStrategy();
            await strategy.ExecuteAsync(async () =>
            {
                using var transaction = context.Database.IsRelational()
                    ? await context.Database.BeginTransactionAsync()
                    : null;
                try
                {
                    await SyncAdminRolePermissionsAsync(roleManager);
                    await SyncModeratorRolePermissionsAsync(roleManager);
                    await SyncUserRolePermissionsAsync(roleManager);
                    await EnsureAdminHasAllPermissionsAsync(userManager, roleManager, configuration);
                    await EnsureUsersHaveBaselineRoleAsync(context, userManager);
                    await SealLegacyUnchainedLedgersAsync(context, logger);

                    if (transaction != null) await transaction.CommitAsync();
                }
                catch
                {
                    if (transaction != null) await transaction.RollbackAsync();
                    throw;
                }
            });
        }

        private static async Task SyncUserRolePermissionsAsync(RoleManager<ApplicationRole> roleManager)
        {
            var userRole = await roleManager.FindByNameAsync("User");
            if (userRole == null) return;

            var existingClaims = await roleManager.GetClaimsAsync(userRole);
            var existingPermissions = existingClaims
                .Where(c => c.Type == "Permission")
                .Select(c => c.Value)
                .ToHashSet();

            foreach (var permission in UserRoleBaselinePermissions)
            {
                if (!existingPermissions.Contains(permission))
                {
                    await roleManager.AddClaimAsync(userRole, new Claim("Permission", permission));
                }
            }
        }

        private static async Task SyncModeratorRolePermissionsAsync(RoleManager<ApplicationRole> roleManager)
        {
            var moderatorRole = await roleManager.FindByNameAsync("Moderator");
            if (moderatorRole == null) return;

            var existingClaims = await roleManager.GetClaimsAsync(moderatorRole);
            var existingPermissions = existingClaims
                .Where(c => c.Type == "Permission")
                .Select(c => c.Value)
                .ToHashSet();

            foreach (var permission in ModeratorRoleBaselinePermissions)
            {
                if (!existingPermissions.Contains(permission))
                {
                    await roleManager.AddClaimAsync(moderatorRole, new Claim("Permission", permission));
                }
            }
        }

        private static async Task EnsureUsersHaveBaselineRoleAsync(
            ApplicationDbContext context,
            UserManager<ApplicationUser> userManager)
        {
            var rolelessUserIds = await context.Users
                .Where(u => !context.Set<IdentityUserRole<Guid>>()
                    .Any(ur => ur.UserId == u.Id))
                .Select(u => u.Id)
                .ToListAsync();

            foreach (var userId in rolelessUserIds)
            {
                var user = await userManager.FindByIdAsync(userId.ToString());
                if (user is null) continue;

                if (!await userManager.IsInRoleAsync(user, "User"))
                {
                    await userManager.AddToRoleAsync(user, "User");
                }
            }
        }

        private static async Task SeedRolesAsync(RoleManager<ApplicationRole> roleManager)
        {
            var roles = new List<string> { "Admin", "Moderator", "User" };

            foreach (var roleName in roles)
            {
                var existingRole = await roleManager.FindByNameAsync(roleName);
                if (existingRole != null) continue;

                var role = new ApplicationRole
                {
                    Name = roleName,
                    NormalizedName = roleName.ToUpper(),
                    IsSystemRole = true,
                };

                var result = await roleManager.CreateAsync(role);
                if (result.Succeeded)
                {
                    if (roleName == "Admin")
                    {
                        var allPermissions = Permissions.GetAllFlatPermissions();
                        foreach (var permission in allPermissions)
                        {
                            await roleManager.AddClaimAsync(role, new Claim("Permission", permission));
                        }
                    }
                    else if (roleName == "Moderator")
                    {
                        foreach (var permission in ModeratorRoleBaselinePermissions)
                        {
                            await roleManager.AddClaimAsync(role, new Claim("Permission", permission));
                        }
                    }
                    else if (roleName == "User")
                    {
                        foreach (var permission in UserRoleBaselinePermissions)
                        {
                            await roleManager.AddClaimAsync(role, new Claim("Permission", permission));
                        }
                    }
                }
            }
        }

        private static async Task SyncAdminRolePermissionsAsync(RoleManager<ApplicationRole> roleManager)
        {
            var adminRole = await roleManager.FindByNameAsync("Admin");
            if (adminRole == null) return;

            var existingClaims = await roleManager.GetClaimsAsync(adminRole);
            var existingPermissions = existingClaims
                .Where(c => c.Type == "Permission")
                .Select(c => c.Value)
                .ToHashSet();

            var allPermissions = Permissions.GetAllFlatPermissions();

            foreach (var permission in allPermissions)
            {
                if (!existingPermissions.Contains(permission))
                {
                    await roleManager.AddClaimAsync(adminRole, new Claim("Permission", permission));
                }
            }

            var permissionsToRemove = existingPermissions
                .Where(p => !allPermissions.Contains(p))
                .ToList();

            foreach (var permission in permissionsToRemove)
            {
                var claim = existingClaims.First(c => c.Type == "Permission" && c.Value == permission);
                await roleManager.RemoveClaimAsync(adminRole, claim);
            }
        }

        private static async Task EnsureAdminHasAllPermissionsAsync(
            UserManager<ApplicationUser> userManager,
            RoleManager<ApplicationRole> roleManager,
            IConfiguration? configuration = null)
        {
            var adminEmail = configuration?["Seed:AdminEmail"] ?? "admin@example.com";
            var adminUser = await userManager.FindByEmailAsync(adminEmail);
            if (adminUser == null) return;

            if (!await userManager.IsInRoleAsync(adminUser, "Admin"))
            {
                await userManager.AddToRoleAsync(adminUser, "Admin");
            }
        }

        private static async Task SeedAdminUserAsync(
            UserManager<ApplicationUser> userManager,
            ApplicationDbContext context,
            IConfiguration? configuration = null,
            ILogger? logger = null)
        {
            var enableAdminSeed = configuration?.GetValue<bool?>("Seed:EnableAdminSeed") ?? true;
            if (!enableAdminSeed)
            {
                logger?.LogInformation("Admin seeding skipped: disabled via configuration (Seed:EnableAdminSeed=false).");
                return;
            }

            var adminEmail = configuration?["Seed:AdminEmail"] ?? "admin@example.com";
            var adminPassword = configuration?["Seed:AdminPassword"];

            var isProduction = string.Equals(configuration?["ASPNETCORE_ENVIRONMENT"], "Production", StringComparison.OrdinalIgnoreCase)
                || string.Equals(Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT"), "Production", StringComparison.OrdinalIgnoreCase);

            if (string.IsNullOrWhiteSpace(adminPassword))
            {
                if (isProduction)
                {
                    logger?.LogWarning("Admin seeding skipped: 'Seed:AdminPassword' configuration or environment variable is missing in Production environment.");
                    return;
                }

                // Default fallback only for local testing and development
                adminPassword = "Admin123!@#";
            }

            var existingAdmin = await userManager.FindByEmailAsync(adminEmail);

            if (existingAdmin == null)
            {
                var adminUser = new ApplicationUser
                {
                    UserName = adminEmail,
                    Email = adminEmail,
                    EmailConfirmed = true,
                    FirstName = "System",
                    LastName = "Administrator",
                    IsActive = true
                };

                var result = await userManager.CreateAsync(adminUser, adminPassword);
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(adminUser, "Admin");
                    logger?.LogInformation("Admin user seeded successfully ({Email}).", adminEmail);
                }
                else
                {
                    var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                    logger?.LogWarning("Failed to seed administrator account: {Errors}", errors);
                }
            }
        }

        private static async Task SeedSiteSettingsAndFeaturedProjectAsync(
            ApplicationDbContext context,
            IConfiguration? configuration,
            ILogger? logger)
        {
            // 0. Ensure SystemSettings.Value column is NVARCHAR(MAX) / text across database providers
            if (context.Database.IsSqlServer())
            {
                try
                {
                    await context.Database.ExecuteSqlRawAsync(
                        "IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('SystemSettings') AND name = 'Value' AND max_length > 0) " +
                        "ALTER TABLE [SystemSettings] ALTER COLUMN [Value] NVARCHAR(MAX) NOT NULL;");
                }
                catch (Exception ex)
                {
                    logger?.LogWarning(ex, "Could not automatically alter SystemSettings.Value column to NVARCHAR(MAX).");
                }
            }
            else if (context.Database.IsNpgsql())
            {
                try
                {
                    await context.Database.ExecuteSqlRawAsync(
                        "ALTER TABLE \"SystemSettings\" ALTER COLUMN \"Value\" TYPE text;");
                }
                catch { }
            }

            static void AddLocalized(
                List<SystemSetting> list,
                string key,
                string description,
                string enValue,
                string frValue,
                string arValue)
            {
                list.Add(new() { Key = key, Value = enValue, Description = description });
                list.Add(new() { Key = $"{key}::en", Value = enValue, Description = $"{description} [EN]" });
                list.Add(new() { Key = $"{key}::fr", Value = frValue, Description = $"{description} [FR]" });
                list.Add(new() { Key = $"{key}::ar", Value = arValue, Description = $"{description} [AR]" });
            }

            var aboutQuotesJson = System.Text.Json.JsonSerializer.Serialize(new[]
            {
                new
                {
                    title = "Domain-Driven Modularity",
                    text = "Clear separation of business rules, application orchestration, and infrastructure implementations.",
                    translations = new
                    {
                        en = new { title = "Domain-Driven Modularity", text = "Clear separation of business rules, application orchestration, and infrastructure implementations." },
                        fr = new { title = "Modularité orientée domaine", text = "Séparation nette des règles métier, de l'orchestration applicative et des adaptateurs d'infrastructure." },
                        ar = new { title = "بنية معيارية موجهة بالمجال", text = "فصل واضح لقواعد الأعمال وتنسيق التطبيق وتكاملات البنية التحتية لضمان أقصى مرونة." }
                    }
                },
                new
                {
                    title = "Enterprise Engineering Standards",
                    text = "Built with comprehensive automated tests, transactional auditing, and production-grade security.",
                    translations = new
                    {
                        en = new { title = "Enterprise Engineering Standards", text = "Built with comprehensive automated tests, transactional auditing, and production-grade security." },
                        fr = new { title = "Standards d'ingénierie entreprise", text = "Conçu avec une couverture de tests automatisés, un audit transactionnel et une sécurité de niveau production." },
                        ar = new { title = "معايير هندسة البرمجيات المؤسسية", text = "مبني باختبارات مؤتمتة شاملة وسجل تدقيق للمعاملات وأمان على مستوى بيئات الإنتاج." }
                    }
                },
                new
                {
                    title = "Modern Reactive Experience",
                    text = "High-performance React 19 interface delivering responsive, accessible ergonomics across all devices.",
                    translations = new
                    {
                        en = new { title = "Modern Reactive Experience", text = "High-performance React 19 interface delivering responsive, accessible ergonomics across all devices." },
                        fr = new { title = "Expérience réactive moderne", text = "Interface React 19 haute performance offrant une ergonomie accessible et réactive sur tous les appareils." },
                        ar = new { title = "تجربة تفاعلية حديثة", text = "واجهة React 19 عالية الأداء توفر استجابة سلسة وسهولة استخدام متكاملة عبر جميع الأجهزة." }
                    }
                }
            });

            var pillarsJson = System.Text.Json.JsonSerializer.Serialize(new[]
            {
                new
                {
                    number = "01",
                    title = "Clean Architecture & CQRS",
                    description = "Strict separation of concerns isolating domain logic, application use-cases, and infrastructure adapters for maximum testability.",
                    translations = new
                    {
                        en = new { title = "Clean Architecture & CQRS", description = "Strict separation of concerns isolating domain logic, application use-cases, and infrastructure adapters for maximum testability." },
                        fr = new { title = "Clean Architecture & CQRS", description = "Séparation stricte des responsabilités isolant la logique métier, les cas d'usage et l'infrastructure pour une testabilité maximale." },
                        ar = new { title = "الهندسة النظيفة و CQRS", description = "فصل صارم للمسؤوليات لعزل منطق النطاق وحالات الاستخدام ومحولات البنية التحتية لأعلى قابلية للاختبار." }
                    }
                },
                new
                {
                    number = "02",
                    title = "Security & Permission RBAC",
                    description = "Granular role-based access control, secure JWT cookie rotation, refresh tokens, and immutable audit outbox records.",
                    translations = new
                    {
                        en = new { title = "Security & Permission RBAC", description = "Granular role-based access control, secure JWT cookie rotation, refresh tokens, and immutable audit outbox records." },
                        fr = new { title = "Sécurité & Contrôle d'Accès RBAC", description = "Gestion fine des permissions par rôle, rotation sécurisée des cookies JWT et journal d'audit immuable par Outbox." },
                        ar = new { title = "الأمان والتحكم في الصلاحيات RBAC", description = "تحكم دقيق في الوصول حسب الأدوار، وتدوير آمن لرموز JWT، وسجلات تدقيق غير قابلة للتعديل." }
                    }
                },
                new
                {
                    number = "03",
                    title = "Database & Cloud Agnostic",
                    description = "Designed for seamless execution across SQL Server and PostgreSQL with pluggable multi-provider media storage.",
                    translations = new
                    {
                        en = new { title = "Database & Cloud Agnostic", description = "Designed for seamless execution across SQL Server and PostgreSQL with pluggable multi-provider media storage." },
                        fr = new { title = "Base de données & Cloud agnostiques", description = "Conçu pour fonctionner sur SQL Server et PostgreSQL avec un stockage média multi-fournisseurs modulaire." },
                        ar = new { title = "مرونة قواعد البيانات والسحابة", description = "مصمم للعمل بسلاسة مع SQL Server وPostgreSQL مع نظام تخزين وسائط متعدد المزودين." }
                    }
                }
            });

            var programSpecsJson = System.Text.Json.JsonSerializer.Serialize(new[]
            {
                new
                {
                    label = "Architecture",
                    value = "Clean Architecture & CQRS",
                    translations = new
                    {
                        en = new { label = "Architecture", value = "Clean Architecture & CQRS" },
                        fr = new { label = "Architecture", value = "Clean Architecture & CQRS" },
                        ar = new { label = "الهيكلة المعمارية", value = "Clean Architecture & CQRS" }
                    }
                },
                new
                {
                    label = "Backend",
                    value = ".NET 9 Minimal APIs",
                    translations = new
                    {
                        en = new { label = "Backend", value = ".NET 9 Minimal APIs" },
                        fr = new { label = "Backend", value = "Minimal APIs .NET 9" },
                        ar = new { label = "الواجهة الخلفية", value = ".NET 9 Minimal APIs" }
                    }
                },
                new
                {
                    label = "Database",
                    value = "SQL Server / PostgreSQL",
                    translations = new
                    {
                        en = new { label = "Database", value = "SQL Server / PostgreSQL" },
                        fr = new { label = "Base de données", value = "SQL Server / PostgreSQL" },
                        ar = new { label = "قاعدة البيانات", value = "SQL Server / PostgreSQL" }
                    }
                },
                new
                {
                    label = "Frontend",
                    value = "React 19 + TypeScript",
                    translations = new
                    {
                        en = new { label = "Frontend", value = "React 19 + TypeScript" },
                        fr = new { label = "Frontend", value = "React 19 + TypeScript" },
                        ar = new { label = "الواجهة الأمامية", value = "React 19 + TypeScript" }
                    }
                },
                new
                {
                    label = "Security",
                    value = "JWT + Refresh Tokens",
                    translations = new
                    {
                        en = new { label = "Security", value = "JWT + Refresh Tokens" },
                        fr = new { label = "Sécurité", value = "JWT + Jetons de rafraîchissement" },
                        ar = new { label = "الأمان", value = "JWT + رموز التحديث" }
                    }
                },
                new
                {
                    label = "Auditing",
                    value = "Transactional Outbox",
                    translations = new
                    {
                        en = new { label = "Auditing", value = "Transactional Outbox" },
                        fr = new { label = "Traçabilité", value = "Audit Outbox transactionnel" },
                        ar = new { label = "التدقيق", value = "سجل تدقيق المعاملات (Outbox)" }
                    }
                }
            });

            var locationsItemsJson = System.Text.Json.JsonSerializer.Serialize(new[]
            {
                new
                {
                    city = "Primary Zone",
                    description = "Primary enterprise production cluster with high availability and automated failover.",
                    highlight = "Core Production",
                    translations = new
                    {
                        en = new { city = "Primary Zone", description = "Primary enterprise production cluster with high availability and automated failover.", highlight = "Core Production" },
                        fr = new { city = "Zone Principale", description = "Cluster de production principal à haute disponibilité avec basculement automatique.", highlight = "Production Cœur" },
                        ar = new { city = "المنطقة الرئيسية", description = "مجموعة الإنتاج الأساسية عالية التوافر مع تجاوز تلقائي للأعطال.", highlight = "الإنتاج الأساسي" }
                    }
                },
                new
                {
                    city = "Secondary Zone",
                    description = "Multi-region replica cluster providing disaster recovery and low-latency edge delivery.",
                    highlight = "Failover Replica",
                    translations = new
                    {
                        en = new { city = "Secondary Zone", description = "Multi-region replica cluster providing disaster recovery and low-latency edge delivery.", highlight = "Failover Replica" },
                        fr = new { city = "Zone Secondaire", description = "Cluster réplique multi-régions assurant la reprise après sinistre et une diffusion à faible latence.", highlight = "Réplique de secours" },
                        ar = new { city = "المنطقة الثانوية", description = "مجموعة نسخ متماثلة متعددة المناطق لضمان استمرارية الأعمال وتوصيل منخفض الكمون.", highlight = "نسخة احتياطية" }
                    }
                },
                new
                {
                    city = "Edge Region",
                    description = "Global CDN and caching edge nodes ensuring lightning-fast static asset distribution.",
                    highlight = "Edge Delivery",
                    translations = new
                    {
                        en = new { city = "Edge Region", description = "Global CDN and caching edge nodes ensuring lightning-fast static asset distribution.", highlight = "Edge Delivery" },
                        fr = new { city = "Région Edge", description = "Nœuds CDN mondiaux et mise en cache en périphérie pour une distribution ultra-rapide des actifs.", highlight = "Diffusion Edge" },
                        ar = new { city = "منطقة الحافة (Edge)", description = "شبكة توزيع محتوى عالمية وعقد تخزين مؤقت تضمن تسليم الأصول بسرعة فائقة.", highlight = "توزيع طرفي" }
                    }
                }
            });

            var newsArticlesJson = System.Text.Json.JsonSerializer.Serialize(new[]
            {
                new
                {
                    id = "news-1",
                    title = "Core Architecture & Platform 1.0 Release",
                    category = "Engineering",
                    date = "October 2026",
                    summary = "The core platform architectural baseline and modular Clean Architecture pipeline have been established.",
                    content = "Featuring ASP.NET Core Minimal APIs, EF Core, CQRS-style handlers, transactional outbox auditing, and modern React 19 frontend.",
                    imageUrl = "/logo.svg",
                    translations = new
                    {
                        en = new
                        {
                            title = "Core Architecture & Platform 1.0 Release",
                            category = "Engineering",
                            date = "October 2026",
                            summary = "The core platform architectural baseline and modular Clean Architecture pipeline have been established.",
                            content = "Featuring ASP.NET Core Minimal APIs, EF Core, CQRS-style handlers, transactional outbox auditing, and modern React 19 frontend."
                        },
                        fr = new
                        {
                            title = "Architecture Cœur & Sortie Plateforme 1.0",
                            category = "Ingénierie",
                            date = "Octobre 2026",
                            summary = "Le socle architectural central et le pipeline modulaire Clean Architecture sont désormais établis.",
                            content = "Intègre ASP.NET Core Minimal APIs, EF Core, des handlers CQRS, un audit transactionnel Outbox et un frontend React 19 moderne."
                        },
                        ar = new
                        {
                            title = "إطلاق البنية الأساسية والمنصة 1.0",
                            category = "الهندسة",
                            date = "أكتوبر 2026",
                            summary = "تم اعتماد الأساس المعماري الرئيسي للمنصة وتدفق العمل المعياري وفق Clean Architecture.",
                            content = "يضم واجهات برمجة ASP.NET Core Minimal APIs، وEF Core، ومعالجات CQRS، ونظام تدقيق المعاملات مع واجهة React 19 الحديثة."
                        }
                    }
                },
                new
                {
                    id = "news-2",
                    title = "Granular RBAC and Security Subsystem Active",
                    category = "Security",
                    date = "September 2026",
                    summary = "Role-based access control and JWT token refresh policies are now active across all API gateways.",
                    content = "Permission-based policies allow declarative endpoint protection and tenant isolation across all enterprise modules.",
                    imageUrl = "/logo.svg",
                    translations = new
                    {
                        en = new
                        {
                            title = "Granular RBAC and Security Subsystem Active",
                            category = "Security",
                            date = "September 2026",
                            summary = "Role-based access control and JWT token refresh policies are now active across all API gateways.",
                            content = "Permission-based policies allow declarative endpoint protection and tenant isolation across all enterprise modules."
                        },
                        fr = new
                        {
                            title = "Contrôle RBAC Granulaire & Sous-système de Sécurité Actifs",
                            category = "Sécurité",
                            date = "Septembre 2026",
                            summary = "Le contrôle d'accès par rôles et la rotation des jetons JWT sont actifs sur toutes les passerelles API.",
                            content = "Les politiques de permissions permettent une protection déclarative des routes et une isolation stricte des modules."
                        },
                        ar = new
                        {
                            title = "تفعيل نظام الأمان الدقيق وصلاحيات RBAC",
                            category = "الأمان",
                            date = "سبتمبر 2026",
                            summary = "أصبح التحكم في الوصول القائم على الأدوار وسياسات تجديد رموز JWT فعّالاً عبر جميع البوابات.",
                            content = "تتيح سياسات الصلاحيات حماية تصريحية لنقاط النهاية وعزلاً كاملاً عبر كافة وحدات المؤسسة."
                        }
                    }
                },
                new
                {
                    id = "news-3",
                    title = "Multi-Storage Media Pipelines and Outbox Auditing",
                    category = "Architecture",
                    date = "August 2026",
                    summary = "High-performance background workers now process asynchronous media conversion and transactional audit logging.",
                    content = "Integrations for local disk, S3/MinIO object stores, and resilient background queues ensure robust operational guarantees.",
                    imageUrl = "/logo.svg",
                    translations = new
                    {
                        en = new
                        {
                            title = "Multi-Storage Media Pipelines and Outbox Auditing",
                            category = "Architecture",
                            date = "August 2026",
                            summary = "High-performance background workers now process asynchronous media conversion and transactional audit logging.",
                            content = "Integrations for local disk, S3/MinIO object stores, and resilient background queues ensure robust operational guarantees."
                        },
                        fr = new
                        {
                            title = "Pipelines Médias Multi-Stockage & Audit Outbox",
                            category = "Architecture",
                            date = "Août 2026",
                            summary = "Des workers haute performance traitent désormais la conversion média asynchrone et la journalisation Outbox.",
                            content = "Les intégrations disque local, S3/MinIO et files de traitement résilientes assurent des garanties opérationnelles fiables."
                        },
                        ar = new
                        {
                            title = "خطوط معالجة الوسائط متعددة التخزين والتدقيق التلقائي",
                            category = "الهيكلة",
                            date = "أغسطس 2026",
                            summary = "تقوم خدمات الخلفية عالية الأداء الآن بمعالجة الوسائط غير المتزامنة وتسجيل التدقيق التلقائي.",
                            content = "تضمن التكاملات مع القرص المحلي وتخزين S3/MinIO وقوائم الانتظار المرنة استقراراً تشغيلياً عالياً."
                        }
                    }
                }
            });

            // 1. Seed System Settings (Ensure all default keys exist with full EN / FR / AR parity)
            var defaultSettings = new List<SystemSetting>
            {
                    new() { Key = "Company.Phone", Value = "+1 (555) 000-0000", Description = "Primary telephone" },
                    new() { Key = "Company.SecondaryPhone", Value = "+1 (555) 000-0001", Description = "Secondary telephone" },
                    new() { Key = "Company.Email", Value = "contact@example.com", Description = "General contact email" },
                    new() { Key = "Company.Website", Value = "https://example.com", Description = "Public website URL" },
                    new() { Key = "Company.RC", Value = "16/00-0984120B22", Description = "Commercial registration number" },
                    new() { Key = "Company.NIF", Value = "002216098412085", Description = "Tax identification number" },
                    new() { Key = "Company.NIS", Value = "092216010045231", Description = "Statistical identifier" },
                    new() { Key = "Company.ArticleImposition", Value = "16010034891", Description = "Tax assessment article" },
                    new() { Key = "Company.PostalCode", Value = "16311", Description = "Postal code" },
                    new() { Key = "Company.Facebook", Value = "https://facebook.com/example", Description = "Facebook page URL" },
                    new() { Key = "Company.Instagram", Value = "https://instagram.com/example", Description = "Instagram profile URL" },
                    new() { Key = "Company.LinkedIn", Value = "https://linkedin.com/company/example", Description = "LinkedIn company URL" },
                    new() { Key = "Company.TikTok", Value = "", Description = "TikTok account URL" },
                    new() { Key = "Company.Ouedkniss", Value = "", Description = "Marketplace store URL" },
                    new() { Key = "Company.MapsUrl", Value = "https://maps.google.com", Description = "Maps location URL" },
                    new() { Key = "Company.LogoUrl", Value = "/logo.svg", Description = "Primary platform logo" },
                    new()
                    {
                        Key = "Company.LogoVariantsJson",
                        Value = System.Text.Json.JsonSerializer.Serialize(new
                        {
                            @default = new { light = "/logo-light.svg", dark = "/logo.svg" },
                            en = new { light = "/logo-light.svg", dark = "/logo.svg" },
                            fr = new { light = "/logo-light.svg", dark = "/logo.svg" },
                            ar = new { light = "/logo-light.svg", dark = "/logo.svg" }
                        }),
                        Description = "Logo variants per language and theme mode (JSON)"
                    },

                    // Localization & Active Languages (English primary default)
                    new() { Key = "Regional.Language", Value = "en", Description = "Default language (en, fr, ar)" },
                    new() { Key = "Regional.EnabledLanguages", Value = "en,fr,ar", Description = "Enabled site languages (CSV: en,fr,ar)" },

                    // Security & Governance Policies
                    new() { Key = "Security.RequireTwoFactor", Value = "false", Description = "Enforce mandatory TOTP 2FA enrollment across operator accounts" },
                    new() { Key = "Security.SessionTimeoutMinutes", Value = "180", Description = "Active session expiration window in minutes" },

                    // Theme & Visual Identity Management
                    new() { Key = "Theme.ActivePreset", Value = "onyx", Description = "Active theme preset (onyx, slate, emerald, champagne, sapphire)" },
                    new() { Key = "Theme.DefaultMode", Value = "dark", Description = "Default color mode (dark, light, system)" },
                    new() { Key = "Theme.PrimaryColor", Value = "", Description = "Primary accent hex override" },
                    new() { Key = "Theme.SecondaryColor", Value = "", Description = "Secondary highlight hex override" },
                    new() { Key = "Theme.FontFamily", Value = "Figtree", Description = "Primary typography family" },

                    // Non-localized media & links
                    new() { Key = "Home.AboutImageUrl", Value = "/logo.svg", Description = "Homepage About section image URL" },
                    new() { Key = "Home.AboutButtonLink", Value = "/about", Description = "Homepage About CTA destination" },
                    new() { Key = "Home.AboutQuotesJson", Value = aboutQuotesJson, Description = "Core architecture principles displayed on the home page" },
                    new()
                    {
                        Key = "Home.HeroImagesJson",
                        Value = System.Text.Json.JsonSerializer.Serialize(new[]
                        {
                            "/hero-residence-placeholder.webp",
                            "/Living_dining room.webp",
                            "/Bedroom_workspace_nook_02.webp",
                            "/bedroom.webp",
                            "/03.webp"
                        }),
                        Description = "Homepage Hero slideshow images (JSON array)"
                    },
                    new() { Key = "Home.StatsYears", Value = "15+", Description = "Stat value: Years of experience" },
                    new() { Key = "Home.StatsProjects", Value = "10+", Description = "Stat value: Delivered projects" },
                    new() { Key = "Home.StatsWilayas", Value = "3", Description = "Stat value: Deployment zones" },
                    new() { Key = "Home.StatsQuality", Value = "100%", Description = "Stat value: Quality SLA" },

                    new() { Key = "Residences.HeroImage", Value = "/hero-residence-placeholder.webp", Description = "Catalog hero background image" },
                    new() { Key = "Residences.Stat2Value", Value = "100%", Description = "Catalog stat 2 value" },
                    new() { Key = "Residences.Stat3Value", Value = "3", Description = "Catalog stat 3 value" },
                    new() { Key = "Residences.Stat4Value", Value = "RBAC", Description = "Catalog stat 4 value" },

                    new() { Key = "About.StoryImageUrl", Value = "/hero-residence-placeholder.webp", Description = "About story section image" },
                    new() { Key = "About.Stat1Value", Value = "", Description = "About stat 1 custom override" },
                    new() { Key = "About.Stat2Value", Value = "", Description = "About stat 2 custom override" },
                    new() { Key = "About.Stat3Value", Value = "", Description = "About stat 3 custom override" },
                    new() { Key = "About.Stat4Value", Value = "", Description = "About stat 4 custom override" },
                    new() { Key = "About.PillarsJson", Value = pillarsJson, Description = "Platform architectural pillars (JSON format)" },
                    new() { Key = "About.ProgramSpecsJson", Value = programSpecsJson, Description = "Technical specifications of the reference implementation (JSON format)" },
                    new() { Key = "About.CtaPrimaryLink", Value = "/catalog", Description = "About primary CTA route" },
                    new() { Key = "About.CtaSecondaryLink", Value = "/contact", Description = "About secondary CTA route" },

                    new() { Key = "Locations.ImageUrl", Value = "/location.webp", Description = "Locations showcase image URL" },
                    new() { Key = "Locations.ItemsJson", Value = locationsItemsJson, Description = "Deployment topologies and regions (JSON format)" },
                    new() { Key = "News.ArticlesJson", Value = newsArticlesJson, Description = "Platform announcements and release notes (JSON format)" }
            };

            // Company localized identity
            AddLocalized(defaultSettings, "Company.Name", "Company display name",
                "Enterprise Platform", "Plateforme Entreprise", "المنصة المؤسسية");
            AddLocalized(defaultSettings, "Company.TradeName", "Company trade name",
                "Enterprise", "Entreprise", "المؤسسة");
            AddLocalized(defaultSettings, "Company.LegalForm", "Company legal structure",
                "Corporation", "SPA", "شركة ذات أسهم");
            AddLocalized(defaultSettings, "Company.Address", "Administrative headquarters address",
                "100 Enterprise Way, Suite 500, Technology Park",
                "100 Avenue de l'Entreprise, Suite 500, Parc Technologique",
                "100 شارع المؤسسة، الجناح 500، القطب التكنولوجي");
            AddLocalized(defaultSettings, "Company.ShowroomAddress", "Client showcase office address",
                "100 Enterprise Way, Suite 500",
                "100 Avenue de l'Entreprise, Suite 500",
                "100 شارع المؤسسة، الجناح 500");
            AddLocalized(defaultSettings, "Company.WorkingHours", "Opening hours",
                "Monday - Friday : 09:00 - 18:00",
                "Dimanche - Jeudi : 08:30 - 17:00",
                "الأحد - الخميس : 08:30 - 17:00");
            AddLocalized(defaultSettings, "Company.LegalRegulator", "Compliance & regulatory notice",
                "Standard Corporate Compliance & ISO-Aligned Security Governance",
                "Conformité d'entreprise standard & Gouvernance sécurité alignée ISO",
                "الامتثال المؤسسي القياسي وحوكمة الأمان المتوافقة مع معايير ISO");

            // Home Page & Hero
            AddLocalized(defaultSettings, "Home.HeroTagline", "Hero eyebrow badge",
                "Enterprise Platform Boilerplate",
                "Socle Applicatif Entreprise",
                "منصة الأعمال المؤسسية المتكاملة");
            AddLocalized(defaultSettings, "Home.HeroHeadline", "Hero primary headline",
                "Scalable Enterprise Solutions Built to Last.",
                "Des Solutions Entreprise Évolutives Conçues pour Durer.",
                "حلول مؤسسية قابلة للتوسع مبنية للاستدامة.");
            AddLocalized(defaultSettings, "Home.HeroSubtitle", "Hero supporting subtitle",
                "Engineered with Clean Architecture and React 19, delivering exceptional performance, reliability, and modularity.",
                "Conçu avec Clean Architecture et React 19, offrant performance, fiabilité et modularité exceptionnelles.",
                "مصممة وفق Clean Architecture وReact 19 لتقديم أداء فائق وموثوقية ومرونة معمارية عالية.");
            AddLocalized(defaultSettings, "Home.AboutBadge", "Homepage About section badge",
                "About Us", "À Propos", "من نحن");
            AddLocalized(defaultSettings, "Home.AboutTitle", "Homepage About section title",
                "Engineering Systems with Excellence.",
                "Concevoir des Systèmes avec Excellence.",
                "هندسة الأنظمة بأعلى معايير التميز.");
            AddLocalized(defaultSettings, "Home.AboutDescription", "Homepage About section description",
                "Built on domain-driven principles and modern fullstack tooling, providing an extensible and secure foundation for enterprise applications.",
                "Fondé sur la séparation des responsabilités et des outils fullstack modernes pour bâtir des plateformes sécurisées et évolutives.",
                "مبنية على مبادئ الهندسة الموجهة بالمجال وأحدث التقنيات لتوفير أساس آمن وقابل للتوسع للتطبيقات المؤسسية.");
            AddLocalized(defaultSettings, "Home.AboutButtonText", "Homepage About CTA text",
                "Explore Catalog", "Explorer le Catalogue", "استكشف الكتالوج");

            // Catalog (/catalog) Page
            AddLocalized(defaultSettings, "Residences.Badge", "Catalog hero badge",
                "Signature Collection", "Collection Signature", "المجموعة المميزة");
            AddLocalized(defaultSettings, "Residences.HeroTitle", "Catalog hero main title",
                "Enterprise Catalog &", "Catalogue & Solutions", "كتالوج الحلول");
            AddLocalized(defaultSettings, "Residences.HeroTitleAccent", "Catalog hero accent title",
                "Platform Modules.", "Modules Plateforme.", "المعيارية المتقدمة.");
            AddLocalized(defaultSettings, "Residences.HeroSubtitle", "Catalog hero subtitle",
                "Explore our modular portfolio of platform components and architectural solutions.",
                "Explorez notre portefeuille modulaire de composants et solutions d'architecture.",
                "استكشف مجموعتنا المعيارية من مكونات المنصة والحلول الهندسية.");
            AddLocalized(defaultSettings, "Residences.StatProjectsLabel", "Catalog stat 1 label",
                "Modules Deployed", "Modules Déployés", "الوحدات المنشورة");
            AddLocalized(defaultSettings, "Residences.Stat2Label", "Catalog stat 2 label",
                "Clean Architecture", "Clean Architecture", "هيكلة نظيفة");
            AddLocalized(defaultSettings, "Residences.Stat3Label", "Catalog stat 3 label",
                "Cloud Zones", "Zones Cloud", "مناطق السحابة");
            AddLocalized(defaultSettings, "Residences.Stat4Label", "Catalog stat 4 label",
                "Permission Security", "Sécurité Permissions", "أمان الصلاحيات");
            AddLocalized(defaultSettings, "Residences.GuaranteesBadge", "Catalog guarantees badge",
                "Enterprise Reliability", "Fiabilité Entreprise", "موثوقية مؤسسية");
            AddLocalized(defaultSettings, "Residences.GuaranteesTitle", "Catalog guarantees title",
                "Build and Scale with Enterprise Confidence.",
                "Développez et Déployez en Toute Confiance.",
                "ابنِ ووسّع مشاريعك بثقة مؤسسية تامة.");
            AddLocalized(defaultSettings, "Residences.GuaranteesDescription", "Catalog guarantees description",
                "We place modular architecture, data integrity, and operational resilience at the core of every deployment.",
                "Nous plaçons l'architecture modulaire, l'intégrité des données et la résilience au cœur de chaque déploiement.",
                "نضع الهيكلة المعيارية وسلامة البيانات والمرونة التشغيلية في صميم كل نظام.");

            // About Page
            AddLocalized(defaultSettings, "About.Architect", "About partner team name",
                "Architecture & Engineering Team",
                "Équipe Architecture & Ingénierie",
                "فريق الهندسة المعمارية والبرمجية");
            AddLocalized(defaultSettings, "About.ArchitectLabel", "About partner label",
                "Engineering Studio", "Bureau d'Ingénierie", "استوديو الهندسة");
            AddLocalized(defaultSettings, "About.Mission", "About company mission",
                "Deliver high-reliability, modular enterprise software solutions designed for scalability and long-term maintainability.",
                "Livrer des solutions logicielles d'entreprise modulaires et fiables, pensées pour la scalabilité et la pérennité.",
                "تقديم حلول برمجية مؤسسية عالية الموثوقية مصممة للتوسع وسهولة الصيانة على المدى الطويل.");
            AddLocalized(defaultSettings, "About.Philosophy", "About governance philosophy",
                "Every component is engineered with strict adherence to architectural separation, comprehensive automated testing, and secure data handling.",
                "Chaque composant respecte une séparation architecturale stricte, des tests automatisés complets et une gestion sécurisée des données.",
                "يتم تصميم كل مكون بالتزام صارم بالفصل المعماري والاختبارات الآلية الشاملة وحماية البيانات.");
            AddLocalized(defaultSettings, "About.HeroBadge", "About hero badge",
                "Enterprise Standards & Excellence", "Standards Entreprise & Excellence", "معايير المؤسسة والتميز");
            AddLocalized(defaultSettings, "About.HeroTitle", "About hero title",
                "A Modern Engineering Foundation", "Un Socle d'Ingénierie Moderne", "أساس هندسي برمجي حديث");
            AddLocalized(defaultSettings, "About.HeroSubtitle", "About hero subtitle",
                "Deliver high-reliability, modular enterprise software solutions designed for scalability and long-term maintainability.",
                "Des solutions logicielles modulaires et fiables conçues pour évoluer durablement avec votre organisation.",
                "تقديم حلول برمجية معيارية موثوقة مصممة للنمو المستدام داخل مؤسستك.");
            AddLocalized(defaultSettings, "About.StoryBadge", "About story badge",
                "Our Philosophy", "Notre Philosophie", "فلسفتنا");
            AddLocalized(defaultSettings, "About.StoryTitle", "About story title",
                "Building resilient software designed to scale across organizations.",
                "Construire des logiciels résilients pensés pour évoluer à grande échelle.",
                "بناء برمجيات مرنة مصممة للتوسع عبر المؤسسات.");
            AddLocalized(defaultSettings, "About.StoryDescription", "About story description",
                "Rooted in software craft, our platform unifies developer velocity with enterprise-grade operational guarantees.",
                "Ancrée dans l'excellence logicielle, notre plateforme allie vélocité de développement et garanties opérationnelles.",
                "بجذور راسخة في إتقان البرمجيات، توحد منصتنا سرعة التطوير مع الضمانات التشغيلية المؤسسية.");
            AddLocalized(defaultSettings, "About.LegalBadge", "About compliance badge",
                "Security & Compliance Guarantees", "Garanties Sécurité & Conformité", "ضمانات الأمان والامتثال");
            AddLocalized(defaultSettings, "About.Stat1Label", "About stat 1 label",
                "Years of Experience", "Années d'Expérience", "سنوات الخبرة");
            AddLocalized(defaultSettings, "About.Stat2Label", "About stat 2 label",
                "Solutions Delivered", "Solutions Livrées", "الحلول المنجزة");
            AddLocalized(defaultSettings, "About.Stat3Label", "About stat 3 label",
                "Deployment Zones", "Régions Déployées", "مناطق الانتشار");
            AddLocalized(defaultSettings, "About.Stat4Label", "About stat 4 label",
                "Compliance & SLA", "Conformité & SLA", "الامتثال وجودة الخدمة");
            AddLocalized(defaultSettings, "About.PillarsBadge", "About pillars badge",
                "Engineering Craft", "Savoir-Faire & Ingénierie", "الخبرة والهندسة");
            AddLocalized(defaultSettings, "About.PillarsTitle", "About pillars title",
                "Enterprise Architectural Principles", "Principes d'Architecture Entreprise", "المبادئ المعمارية المؤسسية");
            AddLocalized(defaultSettings, "About.ProgramBadge", "About program badge",
                "Reference Architecture", "Architecture de Référence", "الهيكلة المرجعية");
            AddLocalized(defaultSettings, "About.ProgramTitle", "About program title",
                "Enterprise Reference Implementation", "Implémentation Entreprise de Référence", "التطبيق المؤسسي المرجعي");
            AddLocalized(defaultSettings, "About.ProgramDescription", "About program description",
                "A showcase of modular domain modeling, extensible schema definitions, and production-ready enterprise workflows.",
                "Vitrine de modélisation modulaire, schémas extensibles et workflows d'entreprise prêts pour la production.",
                "نموذج متكامل لنمذجة النطاق المعيارية وهياكل البيانات القابلة للتوسع وسير العمل الجاهز للإنتاج.");
            AddLocalized(defaultSettings, "About.CtaPrimaryText", "About primary CTA text",
                "Explore Catalog", "Explorer le Catalogue", "استكشف الكتالوج");
            AddLocalized(defaultSettings, "About.CtaSecondaryText", "About secondary CTA text",
                "Contact Us", "Nous Contacter", "تواصل معنا");
            AddLocalized(defaultSettings, "About.SeoTitle", "About SEO title",
                "About the Platform", "À Propos de la Plateforme", "حول المنصة");
            AddLocalized(defaultSettings, "About.SeoDescription", "About SEO description",
                "Enterprise application boilerplate engineered with Clean Architecture and React 19.",
                "Socle applicatif entreprise conçu avec Clean Architecture et React 19.",
                "منصة تطبيقات مؤسسية مصممة وفق Clean Architecture وReact 19.");

            // Locations Section
            AddLocalized(defaultSettings, "Locations.Subtitle", "Locations badge",
                "Deployment Topology", "Topologie de Déploiement", "طوبولوجيا النشر");
            AddLocalized(defaultSettings, "Locations.Title", "Locations section title",
                "Scalable Multi-Region Infrastructure",
                "Une Infrastructure Multi-Régions Évolutive",
                "بنية تحتية متعددة المناطق قابلة للتوسع");
            AddLocalized(defaultSettings, "Locations.Description", "Locations section description",
                "Our platform is designed to deploy seamlessly across global data centers and local enterprise hosting environments.",
                "Notre plateforme est conçue pour se déployer sans friction sur des datacenters mondiaux et environnements locaux.",
                "تم تصميم منصتنا للنشر بسلاسة عبر مراكز البيانات العالمية وبيئات الاستضافة المحلية.");

            // SEO & Route Metadata
            AddLocalized(defaultSettings, "seoGlobalKeywords", "Global SEO keywords",
                "Enterprise Platform, Modular Showcase, Clean Architecture, React 19, .NET 9",
                "Plateforme Entreprise, Vitrine Modulaire, Clean Architecture, React 19, .NET 9",
                "منصة مؤسسية, واجهة عرض معيارية, الهندسة النظيفة, React 19, .NET 9");
            AddLocalized(defaultSettings, "seoFocusNeighborhoods", "SEO target regions",
                "Global Cloud, Europe & MENA, North America",
                "Cloud Global, Europe & MENA, Amérique du Nord",
                "السحابة العالمية, أوروبا وشمال إفريقيا والشرق الأوسط, أمريكا الشمالية");
            AddLocalized(defaultSettings, "seoBrandAliases", "SEO brand aliases",
                "Enterprise Platform, Modular Core",
                "Plateforme Entreprise, Socle Modulaire",
                "المنصة المؤسسية, النواة المعيارية");
            AddLocalized(defaultSettings, "seoTitleHome", "Home SEO title",
                "Enterprise Platform — Modular Fullstack Foundation",
                "Plateforme Entreprise — Socle Fullstack Modulaire",
                "المنصة المؤسسية — أساس برمجي متكامل");
            AddLocalized(defaultSettings, "seoDescHome", "Home SEO description",
                "Discover a clean, domain-agnostic enterprise showcase and administrative platform powered by .NET 9 and React 19.",
                "Découvrez une vitrine entreprise modulaire et son backoffice d'administration propulsés par .NET 9 et React 19.",
                "اكتشف منصة عرض مؤسسية نظيفة ولوحة تحكم إدارية مدعومة بتقنيات .NET 9 وReact 19.");
            AddLocalized(defaultSettings, "seoTitleCatalog", "Catalog SEO title",
                "Solutions Catalog & Specifications | Enterprise Platform",
                "Catalogue des Solutions & Spécifications | Plateforme Entreprise",
                "كتالوج الحلول والمواصفات | المنصة المؤسسية");
            AddLocalized(defaultSettings, "seoDescCatalog", "Catalog SEO description",
                "Browse configurable enterprise catalog items, technical tiers, and modular specifications.",
                "Parcourez nos solutions configurables, variantes techniques et spécifications modulaires.",
                "تصفح عناصر الكتالوج المؤسسي القابلة للتخصيص والمستويات التقنية والمواصفات المعيارية.");
            AddLocalized(defaultSettings, "seoTitleAbout", "About SEO title",
                "About & Engineering Philosophy | Enterprise Platform",
                "À Propos & Philosophie d'Ingénierie | Plateforme Entreprise",
                "من نحن والفلسفة الهندسية | المنصة المؤسسية");
            AddLocalized(defaultSettings, "seoDescAbout", "About SEO description",
                "Learn how Clean Architecture, RBAC security, and dynamic theming power sustainable enterprise software.",
                "Découvrez comment Clean Architecture, sécurité RBAC et studio de thème propulsent vos projets.",
                "تعرف على كيف تدعم الهندسة النظيفة وأمان RBAC وإدارة السمات استدامة البرمجيات المؤسسية.");
            AddLocalized(defaultSettings, "seoTitleActualites", "News SEO title",
                "News & Engineering Releases | Enterprise Platform",
                "Actualités & Publications Techniques | Plateforme Entreprise",
                "الأخبار والإصدارات الهندسية | المنصة المؤسسية");
            AddLocalized(defaultSettings, "seoDescActualites", "News SEO description",
                "Latest engineering milestones, security advisories, and platform release announcements.",
                "Dernières avancées d'ingénierie, notes de sécurité et annonces de version de la plateforme.",
                "أحدث الإنجازات الهندسية وإشعارات الأمان وإعلانات إصدارات المنصة.");
            AddLocalized(defaultSettings, "seoTitleContact", "Contact & Inquiries SEO title",
                "Contact & Private Inquiries | Enterprise Platform",
                "Contact & Demandes Privées | Plateforme Entreprise",
                "اتصل بنا والاستفسارات | المنصة المؤسسية");
            AddLocalized(defaultSettings, "seoDescContact", "Contact SEO description",
                "Schedule a consultation or submit an enterprise inquiry directly through our secure portal.",
                "Planifiez un échange ou envoyez votre demande directement via notre portail sécurisé.",
                "احجز استشارة أو أرسل استفسارك مباشرة عبر بوابتنا الآمنة.");

                var existingSettingsDict = await context.SystemSettings.ToDictionaryAsync(s => s.Key, s => s);
                bool hadExistingLocalizedKeys = existingSettingsDict.Keys.Any(k => k.Contains("::"));

                bool addedAny = false;
                foreach (var setting in defaultSettings)
                {
                    if (!existingSettingsDict.ContainsKey(setting.Key))
                    {
                        await context.SystemSettings.AddAsync(setting);
                        addedAny = true;
                    }
                }

                // Upgrade existing LocalDB installs that were previously seeded without ::en/::fr/::ar translations
                bool upgradedLegacyDefaults = false;
                if (existingSettingsDict.Count > 0)
                {
                    var jsonUpgrades = new Dictionary<string, string>
                    {
                        ["Home.AboutQuotesJson"] = aboutQuotesJson,
                        ["About.PillarsJson"] = pillarsJson,
                        ["About.ProgramSpecsJson"] = programSpecsJson,
                        ["Locations.ItemsJson"] = locationsItemsJson,
                        ["News.ArticlesJson"] = newsArticlesJson
                    };

                    foreach (var pair in jsonUpgrades)
                    {
                        if (existingSettingsDict.TryGetValue(pair.Key, out var existingJson) &&
                            (string.IsNullOrWhiteSpace(existingJson.Value) ||
                             !existingJson.Value.Contains("\"translations\"", StringComparison.OrdinalIgnoreCase) ||
                             !existingJson.Value.Contains("\"ar\"", StringComparison.OrdinalIgnoreCase)))
                        {
                            existingJson.Value = pair.Value;
                            upgradedLegacyDefaults = true;
                        }
                    }
                }

                if (!hadExistingLocalizedKeys && existingSettingsDict.Count > 0)
                {
                    if (existingSettingsDict.TryGetValue("Regional.Language", out var langSetting) &&
                        string.Equals(langSetting.Value, "fr", StringComparison.OrdinalIgnoreCase))
                    {
                        langSetting.Value = "en";
                        upgradedLegacyDefaults = true;
                    }
                    if (existingSettingsDict.TryGetValue("Regional.EnabledLanguages", out var enabledSetting) &&
                        string.Equals(enabledSetting.Value, "fr,en,ar", StringComparison.OrdinalIgnoreCase))
                    {
                        enabledSetting.Value = "en,fr,ar";
                        upgradedLegacyDefaults = true;
                    }

                    // Normalize any mixed French un-suffixed legacy defaults to match English primary
                    var enSettingsMap = defaultSettings
                        .Where(s => !s.Key.Contains("::"))
                        .ToDictionary(s => s.Key, s => s.Value);
                    var legacyMixedFrenchValues = new HashSet<string>(StringComparer.Ordinal)
                    {
                        "À Propos",
                        "Notre Philosophie",
                        "Bureau d'études Partenaire",
                        "Années d'Expérience",
                        "Projets Réalisés & En Cours",
                        "Régions Déployées",
                        "Conformité & SLA",
                        "Savoir-Faire & Ingénierie"
                    };

                    foreach (var kvp in existingSettingsDict)
                    {
                        if (!kvp.Key.Contains("::") &&
                            legacyMixedFrenchValues.Contains(kvp.Value.Value) &&
                            enSettingsMap.TryGetValue(kvp.Key, out var cleanEn))
                        {
                            kvp.Value.Value = cleanEn;
                            upgradedLegacyDefaults = true;
                        }
                    }

                    if (existingSettingsDict.TryGetValue("Company.LogoVariantsJson", out var logoVarSetting) &&
                        !string.IsNullOrWhiteSpace(logoVarSetting.Value) &&
                        !logoVarSetting.Value.Contains("\"en\""))
                    {
                        logoVarSetting.Value = defaultSettings.First(s => s.Key == "Company.LogoVariantsJson").Value;
                        upgradedLegacyDefaults = true;
                    }
                }

                if (addedAny || upgradedLegacyDefaults)
                {
                    await context.SaveChangesAsync();
                    logger?.LogInformation("Default and multilingual system settings synchronized successfully.");
                }

                // Clear stale Onyx-Dark baked overrides so Light/Dark mode switching works with preset defaults
                var activePresetSetting = await context.SystemSettings.FirstOrDefaultAsync(s => s.Key == "Theme.ActivePreset");
                if (activePresetSetting?.Value == "onyx")
                {
                    var staleDefaults = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
                    {
                        ["Theme.BackgroundColor"] = "#09090B",
                        ["Theme.CardColor"] = "#16161B",
                        ["Theme.TextColor"] = "#FAFAFA",
                        ["Theme.BorderColor"] = "#33333F",
                        ["Theme.HighlightColor"] = "#272732",
                        ["Theme.PrimaryColor"] = "#D4AF37",
                        ["Theme.SecondaryColor"] = "#0EA5E9"
                    };
                    var themeKeys = staleDefaults.Keys.ToList();
                    var existingThemeOverrides = await context.SystemSettings
                        .Where(s => themeKeys.Contains(s.Key) && s.Value != "")
                        .ToListAsync();
                    bool clearedStale = false;
                    foreach (var s in existingThemeOverrides)
                    {
                        if (staleDefaults.TryGetValue(s.Key, out var bakedHex) &&
                            string.Equals(s.Value, bakedHex, StringComparison.OrdinalIgnoreCase))
                        {
                            s.Value = "";
                            clearedStale = true;
                        }
                    }
                    if (clearedStale)
                    {
                        await context.SaveChangesAsync();
                        logger?.LogInformation("Cleared stale baked Onyx-Dark theme overrides to restore Light/Dark preset parity.");
                    }
                }

            // 2. Sample Data Seeding Guard
            var isProduction = string.Equals(configuration?["ASPNETCORE_ENVIRONMENT"], "Production", StringComparison.OrdinalIgnoreCase)
                || string.Equals(Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT"), "Production", StringComparison.OrdinalIgnoreCase);

            var enableSampleData = configuration?.GetValue<bool?>("Seed:EnableSampleData") ?? (!isProduction);

            if (!enableSampleData)
            {
                logger?.LogInformation("Sample catalog item seeding skipped (Seed:EnableSampleData=false or Production environment).");
                return;
            }

            // Auto-align legacy table names if upgrading from previous domain model
            if (context.Database.IsSqlServer())
            {
                try
                {
                    await context.Database.ExecuteSqlRawAsync(@"
                        IF EXISTS (SELECT 1 FROM sys.tables WHERE name = 'RealEstateProjects') 
                           AND NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'CatalogItems')
                        BEGIN
                            EXEC sp_rename 'RealEstateProjects', 'CatalogItems';
                        END;
                        IF EXISTS (SELECT 1 FROM sys.tables WHERE name = 'ProjectUnits') 
                           AND NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'ItemVariants')
                        BEGIN
                            EXEC sp_rename 'ProjectUnits', 'ItemVariants';
                        END;
                    ");
                }
                catch (Exception ex)
                {
                    logger?.LogWarning(ex, "Could not execute automatic table rename for CatalogItems / ItemVariants.");
                }
            }
            else if (context.Database.IsNpgsql())
            {
                try
                {
                    await context.Database.ExecuteSqlRawAsync(@"
                        DO $$
                        BEGIN
                            IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'RealEstateProjects') 
                               AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'CatalogItems') THEN
                                ALTER TABLE ""RealEstateProjects"" RENAME TO ""CatalogItems"";
                            END IF;
                            IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ProjectUnits') 
                               AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ItemVariants') THEN
                                ALTER TABLE ""ProjectUnits"" RENAME TO ""ItemVariants"";
                            END IF;
                        END $$;
                    ");
                }
                catch { }
            }

            var sampleProjectTranslationsJson = System.Text.Json.JsonSerializer.Serialize(new
            {
                en = new
                {
                    name = "Sample Project Alpha",
                    developer = "Enterprise Platform",
                    location = "Global Cloud Region",
                    deliveryDate = "2026",
                    status = "Active Deployment",
                    shortDescription = "Flagship enterprise application architecture featuring Clean Architecture and modern React.",
                    seoDescription = "Explore Sample Project Alpha — flagship enterprise architecture built with .NET Clean Architecture and React 19.",
                    seoKeywords = new[] { "enterprise architecture", "clean architecture", "cloud platform", "scalable solution" },
                    stats = new[]
                    {
                        new { label = "Capacity", value = "10,000 req/s" },
                        new { label = "Availability", value = "99.99%" },
                        new { label = "Latency", value = "< 15 ms" },
                        new { label = "Test Coverage", value = "92%" },
                        new { label = "Architecture", value = "Clean / CQRS" },
                        new { label = "Security", value = "RBAC / Outbox" }
                    },
                    visionHeadline = "Engineering resilient enterprise software.",
                    visionParagraphs = new[]
                    {
                        "Designed from first principles to provide enterprise teams with a clean, decoupled fullstack foundation.",
                        "The backend leverages .NET 9 Minimal APIs with EF Core, permission-based RBAC, and transactional audit outbox messaging.",
                        "The frontend delivers a reactive, type-safe experience built with React 19, TypeScript, and modern state stores."
                    },
                    visionQuoteText = "A clean separation of concerns creates software that endures and evolves with minimal friction.",
                    visionQuoteAuthor = "Architecture & Engineering Team",
                    commitments = new[]
                    {
                        "Enterprise 99.99% Availability Service Level Agreement.",
                        "Granular permission authorization with JWT token rotation.",
                        "Transactional outbox historical audit trail tracking.",
                        "Multi-provider cloud storage resolution (Local, S3, Azure)."
                    }
                },
                fr = new
                {
                    name = "Projet Modèle Alpha",
                    developer = "Plateforme Entreprise",
                    location = "Région Cloud Globale",
                    deliveryDate = "2026",
                    status = "Déploiement Actif",
                    shortDescription = "Architecture applicative d'entreprise phare alliant Clean Architecture et React 19 moderne.",
                    seoDescription = "Découvrez Projet Modèle Alpha — architecture entreprise propulsée par .NET Clean Architecture et React 19.",
                    seoKeywords = new[] { "architecture entreprise", "clean architecture", "plateforme cloud", "solution évolutive" },
                    stats = new[]
                    {
                        new { label = "Capacité", value = "10 000 req/s" },
                        new { label = "Disponibilité", value = "99,99 %" },
                        new { label = "Latence", value = "< 15 ms" },
                        new { label = "Couverture Tests", value = "92 %" },
                        new { label = "Architecture", value = "Clean / CQRS" },
                        new { label = "Sécurité", value = "RBAC / Outbox" }
                    },
                    visionHeadline = "Ingénierie de logiciels d'entreprise résilients.",
                    visionParagraphs = new[]
                    {
                        "Conçu dès l'origine pour offrir aux équipes un socle fullstack propre et découplé.",
                        "Le backend s'appuie sur ASP.NET Minimal APIs avec EF Core, RBAC granulaire et audit transactionnel.",
                        "Le frontend propose une expérience réactive et typée bâtie avec React 19 et TypeScript."
                    },
                    visionQuoteText = "Une séparation claire des responsabilités produit des logiciels durables et évolutifs.",
                    visionQuoteAuthor = "Équipe Architecture & Ingénierie",
                    commitments = new[]
                    {
                        "Accord de niveau de service SLA 99,99 %.",
                        "Autorisation granulaire par permissions avec rotation JWT.",
                        "Traçabilité historique via journal d'audit transactionnel Outbox.",
                        "Stockage média multi-fournisseurs (Local, S3, Azure)."
                    }
                },
                ar = new
                {
                    name = "المشروع النموذجي ألفا",
                    developer = "المنصة المؤسسية",
                    location = "منطقة السحابة العالمية",
                    deliveryDate = "2026",
                    status = "نشر نشط",
                    shortDescription = "هيكلة تطبيقات مؤسسية رائدة تجمع بين Clean Architecture وReact 19 الحديث.",
                    seoDescription = "استكشف المشروع النموذجي ألفا — هيكلة مؤسسية مبنية على .NET Clean Architecture وReact 19.",
                    seoKeywords = new[] { "هيكلة مؤسسية", "معمارية نظيفة", "منصة سحابية", "حل قابل للتوسع" },
                    stats = new[]
                    {
                        new { label = "السعة", value = "10,000 طلب/ث" },
                        new { label = "التوافر", value = "99.99%" },
                        new { label = "زمن الاستجابة", value = "< 15 مللي ث" },
                        new { label = "تغطية الاختبارات", value = "92%" },
                        new { label = "الهيكلة", value = "Clean / CQRS" },
                        new { label = "الأمان", value = "RBAC / Outbox" }
                    },
                    visionHeadline = "هندسة برمجيات مؤسسية عالية الموثوقية.",
                    visionParagraphs = new[]
                    {
                        "مصمم من الأساس لتزويد الفرق البرمجية ببنية متكاملة ونظيفة ومفصولة الطبقات.",
                        "تعتمد الواجهة الخلفية على .NET 9 Minimal APIs مع EF Core وصلاحيات RBAC وسجل تدقيق Outbox.",
                        "تقدم الواجهة الأمامية تجربة تفاعلية سريعة وآمنة الأنواع باستخدام React 19 وTypeScript."
                    },
                    visionQuoteText = "الفصل الواضح للمسؤوليات ينتج برمجيات مستدامة تتطور بسلاسة ومرونة.",
                    visionQuoteAuthor = "فريق الهندسة المعمارية والبرمجية",
                    commitments = new[]
                    {
                        "اتفاقية مستوى خدمة مؤسسية بتوافر 99.99%.",
                        "تحكم دقيق بالصلاحيات مع تدوير آمن لرموز JWT.",
                        "تتبع تاريخي غير قابل للتعديل عبر نظام تدقيق المعاملات Outbox.",
                        "تخزين سحابي متعدد المزودين للوسائط (محلي، S3، Azure)."
                    }
                }
            });

            // If catalog items already exist in the database, backfill missing localized JSON only on the default Sample Project Alpha without mutating user items.
            if (await context.CatalogItems.AnyAsync())
            {
                var existingSample = await context.CatalogItems.FirstOrDefaultAsync(p => p.Name == "Sample Project Alpha");
                if (existingSample != null &&
                    (string.IsNullOrWhiteSpace(existingSample.TranslationsJson) ||
                     existingSample.TranslationsJson == "{}" ||
                     !existingSample.TranslationsJson.Contains("\"ar\"", StringComparison.OrdinalIgnoreCase)))
                {
                    existingSample.TranslationsJson = sampleProjectTranslationsJson;
                    await context.SaveChangesAsync();
                    logger?.LogInformation("Backfilled multilingual translations on existing Sample Project Alpha.");
                }
                else
                {
                    logger?.LogInformation("Existing catalog items detected. Sample seeding skipped to protect data integrity.");
                }
                return;
            }

            // 3. Ensure Media Assets for Sample Showcase Alpha exist
            var heroMedia = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "showcase_hero.webp", "Catalog/Items");
            var livingDiningMedia = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "module_cluster.webp", "Catalog/Variants");
            var livingDining02Media = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "module_storage.webp", "Catalog/Variants");
            var bedroomMedia = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "system_node.webp", "Catalog/Variants");
            var bedroomNookMedia = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "telemetry_hub.webp", "Catalog/Variants");
            var bedroomNook02Media = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "gateway_node.webp", "Catalog/Variants");
            var exterior01Media = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "architecture_overview.webp", "Catalog/Items");
            var exterior025Media = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "pipeline_runtime.webp", "Catalog/Items");
            var exterior03Media = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "datacenter_cluster.webp", "Catalog/Items");
            var heroPlaceholder2Media = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "infrastructure_edge.webp", "Catalog/Items");
            var locationMedia = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "network_mesh.webp", "Catalog/Items");

            var blueprintF4R = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "spec_standard.webp", "Catalog/Documents");
            var blueprintF4CR = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "spec_premium.webp", "Catalog/Documents");
            var blueprintF3CR = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "spec_enterprise.webp", "Catalog/Documents");
            var blueprintF2A = await GetOrCreateMediaAssetAsync(context, "/logo.svg", "spec_developer.webp", "Catalog/Documents");

            await context.SaveChangesAsync();

            // 4. Seed Sample Project Alpha
            var sampleProject = await context.CatalogItems
                .Include(p => p.Units)
                .FirstOrDefaultAsync(p => p.Name == "Sample Project Alpha");

            var galleryMediaIds = new List<Guid>
            {
                heroMedia.Id,
                livingDiningMedia.Id,
                livingDining02Media.Id,
                bedroomMedia.Id,
                bedroomNookMedia.Id,
                exterior01Media.Id,
                exterior025Media.Id,
                exterior03Media.Id,
                heroPlaceholder2Media.Id,
                locationMedia.Id
            };

            var visionImages = new List<OverviewImage>
            {
                new() { MediaAssetId = exterior01Media.Id, Alt = "Architecture Overview", Title = "System Architecture", Category = "Platform Overview", HeightClass = "h-[300px] md:h-[380px]" },
                new() { MediaAssetId = bedroomMedia.Id, Alt = "Module Configuration", Title = "Module Design", Category = "Component Design", HeightClass = "h-[240px] md:h-[300px]" },
                new() { MediaAssetId = livingDiningMedia.Id, Alt = "Runtime Pipeline", Title = "Pipeline Orchestration", Category = "Runtime Performance", HeightClass = "h-[240px] md:h-[300px]" },
                new() { MediaAssetId = bedroomNookMedia.Id, Alt = "Developer Experience", Title = "Developer Ergonomics", Category = "Developer Tools", HeightClass = "h-[300px] md:h-[380px]" }
            };

            if (sampleProject == null)
            {
                sampleProject = new CatalogItem
                {
                    Name = "Sample Project Alpha",
                    Slug = "sample-project-alpha",
                    Developer = "Enterprise Platform",
                    Location = "Global Cloud Region",
                    Status = "Active Deployment",
                    DeliveryDate = "2026",
                    ShortDescription = "Flagship enterprise application architecture featuring Clean Architecture and modern React.",
                    SeoDescription = "Explore Sample Project Alpha — flagship enterprise architecture built with .NET Clean Architecture and React 19.",
                    SeoKeywords = new List<string> { "enterprise architecture", "clean architecture", "cloud platform", "scalable solution" },
                    TranslationsJson = sampleProjectTranslationsJson,
                    IsFeatured = true,
                    IsActive = true,
                    HeroImageMediaAssetId = heroMedia.Id,
                    GalleryMediaAssetIds = galleryMediaIds,
                    Stats = new List<ItemStat>
                    {
                        new() { Label = "Capacity", Value = "10,000 req/s" },
                        new() { Label = "Availability", Value = "99.99%" },
                        new() { Label = "Latency", Value = "< 15 ms" },
                        new() { Label = "Test Coverage", Value = "92%" },
                        new() { Label = "Architecture", Value = "Clean / CQRS" },
                        new() { Label = "Security", Value = "RBAC / Outbox" }
                    },
                    Vision = new ItemOverview
                    {
                        Headline = "Engineering resilient enterprise software.",
                        Paragraphs = new List<string>
                        {
                            "Designed from first principles to provide enterprise teams with a clean, decoupled fullstack foundation.",
                            "The backend leverages .NET 9 Minimal APIs with EF Core, permission-based RBAC, and transactional audit outbox messaging.",
                            "The frontend delivers a reactive, type-safe experience built with React 19, TypeScript, and modern state stores."
                        },
                        QuoteText = "A clean separation of concerns creates software that endures and evolves with minimal friction.",
                        QuoteAuthor = "Architecture & Engineering Team",
                        Images = visionImages
                    },
                    Materials = new ItemSpecifications
                    {
                        MainSpecs = new List<ItemSpecification>
                        {
                            new() { IconName = "ShieldCheck", Title = "Security & Auth", Description = "Granular permission authorization, JWT cookie storage, and automated refresh token rotation." },
                            new() { IconName = "Sparkles", Title = "Audit Trail Outbox", Description = "Transactional outbox interceptor recording complete entity mutation audit logs." },
                            new() { IconName = "Layers", Title = "Database Agnostic", Description = "First-class support for SQL Server and PostgreSQL with isolated migration assemblies." },
                            new() { IconName = "Database", Title = "Media Pipeline", Description = "Asynchronous image compression, thumbnail generation, and multi-provider storage resolution." }
                        },
                        TechHighlights = new List<ItemSpecification>
                        {
                            new() { IconName = "Cpu", Title = "Background Services", Description = "Resilient background worker queues for notifications and asynchronous processing." },
                            new() { IconName = "Key", Title = "Dynamic Configuration", Description = "Runtime system settings engine with encrypted credentials and fast lookup cache." }
                        }
                    },
                    Commitments = new List<string>
                    {
                        "Enterprise 99.99% Availability Service Level Agreement.",
                        "Granular permission authorization with JWT token rotation.",
                        "Transactional outbox historical audit trail tracking.",
                        "Multi-provider cloud storage resolution (Local, S3, Azure)."
                    }
                };

                AddSampleUnits(sampleProject, livingDiningMedia, livingDining02Media, bedroomMedia, bedroomNookMedia, bedroomNook02Media, exterior03Media, heroPlaceholder2Media, blueprintF4R, blueprintF4CR, blueprintF3CR, blueprintF2A);

                context.CatalogItems.Add(sampleProject);
                await context.SaveChangesAsync();
                logger?.LogInformation("Sample Project Alpha seeded successfully with {Count} item variants.", sampleProject.Units.Count);
            }
            else if (string.IsNullOrWhiteSpace(sampleProject.TranslationsJson) || sampleProject.TranslationsJson == "{}")
            {
                sampleProject.TranslationsJson = sampleProjectTranslationsJson;
                await context.SaveChangesAsync();
                logger?.LogInformation("Backfilled multilingual translations on existing Sample Project Alpha.");
            }
            
        }

        private static async Task<MediaAsset> GetOrCreateMediaAssetAsync(
            ApplicationDbContext context,
            string path,
            string originalFileName,
            string moduleContext)
        {
            var existing = await context.MediaAssets.FirstOrDefaultAsync(m => m.Path == path);
            if (existing != null)
            {
                return existing;
            }

            var asset = new MediaAsset
            {
                Id = Guid.NewGuid(),
                OriginalFileName = originalFileName,
                SystemFileName = originalFileName,
                Path = path,
                Extension = Path.GetExtension(originalFileName).ToLowerInvariant(),
                ContentType = "image/webp",
                SizeBytes = 0,
                IsExternal = true,
                ModuleContext = moduleContext,
                ProviderName = "Local",
                Status = MediaProcessingStatus.Ready,
                CreatedAt = DateTime.UtcNow,
                IsActive = true,
                RowVersion = new byte[] { 1 }
            };

            await context.MediaAssets.AddAsync(asset);
            return asset;
        }

        private static void AddSampleUnits(
            CatalogItem item,
            MediaAsset livingDiningMedia,
            MediaAsset livingDining02Media,
            MediaAsset bedroomMedia,
            MediaAsset bedroomNookMedia,
            MediaAsset bedroomNook02Media,
            MediaAsset exterior03Media,
            MediaAsset heroPlaceholder2Media,
            MediaAsset blueprintF4R,
            MediaAsset blueprintF4CR,
            MediaAsset blueprintF3CR,
            MediaAsset blueprintF2A)
        {
            item.AddUnit(new ItemVariant
            {
                Title = "Variant Alpha - Standard",
                Typology = "Standard Edition",
                Level = "Tier 1",
                DimensionSpec = "64 vCPU",
                SurfaceExt = "Dedicated IO",
                Bedrooms = 0,
                Bathrooms = 0,
                Price = 3200m,
                Status = "Available",
                IsFeatured = true,
                IsActive = true,
                CoverImageMediaAssetId = livingDiningMedia.Id,
                BlueprintMediaAssetId = blueprintF4R.Id,
                Rooms = new List<string> { "Compute: 16 Cores (vCPU)", "Memory: 64 GB (DDR5)", "Storage: 2 TB (NVMe)", "Throughput: 10 Gbps (Fiber)" }
            });

            item.AddUnit(new ItemVariant
            {
                Title = "Variant Alpha - Premium",
                Typology = "Premium Edition",
                Level = "Tier 1",
                DimensionSpec = "128 vCPU",
                SurfaceExt = "High-Speed Connect",
                Bedrooms = 0,
                Bathrooms = 0,
                Price = 4800m,
                Status = "Available",
                IsFeatured = false,
                IsActive = true,
                CoverImageMediaAssetId = livingDining02Media.Id,
                BlueprintMediaAssetId = blueprintF4R.Id,
                Rooms = new List<string> { "Compute: 32 Cores (vCPU)", "Memory: 128 GB (DDR5)", "Storage: 4 TB (NVMe)", "Throughput: 25 Gbps (Fiber)" }
            });

            item.AddUnit(new ItemVariant
            {
                Title = "Variant Beta - High Performance",
                Typology = "High Performance Tier",
                Level = "Tier 2",
                DimensionSpec = "256 vCPU",
                SurfaceExt = "Multi-Region Cluster",
                Bedrooms = 0,
                Bathrooms = 0,
                Price = 7500m,
                Status = "Available",
                IsFeatured = true,
                IsActive = true,
                CoverImageMediaAssetId = bedroomMedia.Id,
                BlueprintMediaAssetId = blueprintF4CR.Id,
                Rooms = new List<string> { "Compute: 64 Cores (vCPU)", "Memory: 256 GB (ECC)", "Storage: 8 TB (NVMe-oF)", "Throughput: 100 Gbps (InfiniBand)" }
            });

            item.AddUnit(new ItemVariant
            {
                Title = "Variant Beta - Balanced",
                Typology = "Balanced Tier",
                Level = "Tier 2",
                DimensionSpec = "64 vCPU",
                SurfaceExt = "Standard IO",
                Bedrooms = 0,
                Bathrooms = 0,
                Price = 2900m,
                Status = "Available",
                IsFeatured = false,
                IsActive = true,
                CoverImageMediaAssetId = bedroomNook02Media.Id,
                BlueprintMediaAssetId = blueprintF4CR.Id,
                Rooms = new List<string> { "Compute: 16 Cores (vCPU)", "Memory: 64 GB (DDR5)", "Storage: 2 TB (NVMe)", "Throughput: 10 Gbps (Fiber)" }
            });

            item.AddUnit(new ItemVariant
            {
                Title = "Variant Gamma - Compact",
                Typology = "Compact Tier",
                Level = "Tier 3",
                DimensionSpec = "32 vCPU",
                SurfaceExt = "Edge Optimized",
                Bedrooms = 0,
                Bathrooms = 0,
                Price = 1600m,
                Status = "Available",
                IsFeatured = true,
                IsActive = true,
                CoverImageMediaAssetId = bedroomNookMedia.Id,
                BlueprintMediaAssetId = blueprintF3CR.Id,
                Rooms = new List<string> { "Compute: 8 Cores (vCPU)", "Memory: 32 GB (LPDDR5)", "Storage: 1 TB (NVMe)", "Throughput: 5 Gbps (Edge)" }
            });

            item.AddUnit(new ItemVariant
            {
                Title = "Variant Gamma - Enterprise",
                Typology = "Enterprise Edition",
                Level = "Tier 3",
                DimensionSpec = "64 vCPU",
                SurfaceExt = "Dedicated Network",
                Bedrooms = 0,
                Bathrooms = 0,
                Price = 3600m,
                Status = "Available",
                IsFeatured = false,
                IsActive = true,
                CoverImageMediaAssetId = livingDiningMedia.Id,
                BlueprintMediaAssetId = blueprintF3CR.Id,
                Rooms = new List<string> { "Compute: 16 Cores (vCPU)", "Memory: 64 GB (DDR5)", "Storage: 2 TB (NVMe)", "Throughput: 10 Gbps (Dedicated)" }
            });

            item.AddUnit(new ItemVariant
            {
                Title = "Variant Delta - Cloud Scale",
                Typology = "Cloud Scale Cluster",
                Level = "Top Tier",
                DimensionSpec = "512 vCPU",
                SurfaceExt = "Global Anycast Routing",
                Bedrooms = 0,
                Bathrooms = 0,
                Price = 12000m,
                Status = "Available",
                IsFeatured = true,
                IsActive = true,
                CoverImageMediaAssetId = exterior03Media.Id,
                BlueprintMediaAssetId = blueprintF4CR.Id,
                Rooms = new List<string> { "Compute: 128 Cores (vCPU)", "Memory: 512 GB (ECC)", "Storage: 16 TB (NVMe-oF)", "Throughput: 200 Gbps (Dual InfiniBand)" }
            });

            item.AddUnit(new ItemVariant
            {
                Title = "Variant Delta - Lightweight",
                Typology = "Lightweight Container",
                Level = "Top Tier",
                DimensionSpec = "16 vCPU",
                SurfaceExt = "Serverless Edge",
                Bedrooms = 0,
                Bathrooms = 0,
                Price = 950m,
                Status = "Available",
                IsFeatured = false,
                IsActive = true,
                CoverImageMediaAssetId = heroPlaceholder2Media.Id,
                BlueprintMediaAssetId = blueprintF2A.Id,
                Rooms = new List<string> { "Compute: 4 Cores (vCPU)", "Memory: 16 GB (LPDDR5)", "Storage: 512 GB (NVMe)", "Throughput: 2 Gbps (Edge)" }
            });
        }

        private static async Task SealLegacyUnchainedLedgersAsync(ApplicationDbContext context, ILogger? logger)
        {
            var unchainedSecurity = await context.SecurityAuditLogs
                .Where(l => l.SequenceNumber <= 0 || l.Hash == null)
                .ToListAsync();

            if (unchainedSecurity.Count > 0)
            {
                var lastSealedSecurity = await context.SecurityAuditLogs
                    .AsNoTracking()
                    .Where(l => l.SequenceNumber > 0 && l.Hash != null)
                    .OrderByDescending(l => l.SequenceNumber)
                    .FirstOrDefaultAsync();

                long seq = lastSealedSecurity?.SequenceNumber ?? 0;
                string prevHash = lastSealedSecurity?.Hash ?? Services.Auditing.ServerSecurityAuditService.GenesisHash;

                foreach (var log in unchainedSecurity.OrderBy(l => l.Timestamp))
                {
                    seq++;
                    log.SequenceNumber = seq;
                    log.PreviousHash = prevHash;
                    log.Hash = Services.Auditing.ServerSecurityAuditService.ComputeLedgerHash(
                        seq,
                        log.Timestamp,
                        log.EventType,
                        log.UserId,
                        log.UserEmail,
                        log.Success,
                        log.SourceIp,
                        log.Details,
                        prevHash);
                    prevHash = log.Hash;
                }

                await context.SaveChangesAsync();
                logger?.LogInformation("Cryptographically sealed {Count} legacy security audit log entries.", unchainedSecurity.Count);
            }

            var unchainedData = await context.AuditTrails
                .Where(t => t.SequenceNumber <= 0 || t.Hash == null)
                .ToListAsync();

            if (unchainedData.Count > 0)
            {
                var lastSealedData = await context.AuditTrails
                    .AsNoTracking()
                    .Where(t => t.SequenceNumber > 0 && t.Hash != null)
                    .OrderByDescending(t => t.SequenceNumber)
                    .FirstOrDefaultAsync();

                long seq = lastSealedData?.SequenceNumber ?? 0;
                string prevHash = lastSealedData?.Hash ?? Services.Auditing.ServerAuditService.GenesisHash;

                foreach (var trail in unchainedData.OrderBy(t => t.DateTime))
                {
                    seq++;
                    trail.SequenceNumber = seq;
                    trail.PreviousHash = prevHash;
                    trail.Hash = Services.Auditing.ServerAuditService.ComputeAuditLedgerHash(
                        seq,
                        trail.Timestamp,
                        trail.TableName,
                        trail.AuditType.ToString(),
                        trail.PrimaryKey,
                        trail.OldValues,
                        trail.NewValues,
                        prevHash);
                    prevHash = trail.Hash;
                }

                await context.SaveChangesAsync();
                logger?.LogInformation("Cryptographically sealed {Count} legacy data audit trail entries.", unchainedData.Count);
            }
        }
    }
}
