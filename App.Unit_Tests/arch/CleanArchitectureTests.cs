using App.Application.Interfaces.Auth;
using App.Infrastructure.Identity;
using FluentAssertions;
using NetArchTest.Rules;
using Xunit;

namespace App.Unit_Tests.arch
{
    public class CleanArchitectureTests
    {
        // Define the core namespace boundaries of our Vertical Slice / Clean Architecture
        private const string DomainNamespace = "App.Domain";
        private const string ApplicationNamespace = "App.Application";
        private const string InfrastructureNamespace = "App.Infrastructure";

        // We include both potential server namespaces based on the refactoring blueprint
        private readonly string[] ServerNamespaces =
        {
            "App.Server",
            "App.Server"
        };

        [Fact]
        public void ApplicationLayer_ShouldNot_HaveDependencyOn_Infrastructure()
        {
            // Arrange
            var applicationAssembly = typeof(IAuthService).Assembly;

            // Act
            var result = Types.InAssembly(applicationAssembly)
                .ShouldNot()
                .HaveDependencyOn(InfrastructureNamespace)
                .GetResult();

            // Assert
            result.IsSuccessful.Should().BeTrue("The Application layer (CQRS, Interfaces, DTOs) must be completely ignorant of the Infrastructure layer (EF Core, Identity, Encryption).");
        }

        [Fact]
        public void ApplicationLayer_ShouldNot_HaveDependencyOn_Server()
        {
            // Arrange
            var applicationAssembly = typeof(IAuthService).Assembly;

            // Act
            var result = Types.InAssembly(applicationAssembly)
                .ShouldNot()
                .HaveDependencyOnAny(ServerNamespaces)
                .GetResult();

            // Assert
            result.IsSuccessful.Should().BeTrue("The Application layer must not depend on HTTP contexts, Minimal APIs, or Server routing.");
        }

        [Fact]
        public void InfrastructureLayer_ShouldNot_HaveDependencyOn_Server()
        {
            // Arrange
            var infrastructureAssembly = typeof(AuthService).Assembly;

            // Act
            var result = Types.InAssembly(infrastructureAssembly)
                .ShouldNot()
                .HaveDependencyOnAny(ServerNamespaces)
                .GetResult();

            // Assert
            result.IsSuccessful.Should().BeTrue("The Infrastructure layer (Database, Auth Services) should not know about the Web API Server implementation.");
        }

        [Fact]
        public void Dtos_Should_ResideIn_ApplicationLayer()
        {
            var applicationAssembly = typeof(IAuthService).Assembly;

            var result = Types.InAssembly(applicationAssembly)
                .That()
                .HaveNameEndingWith("Dto")
                .Should()
                .ResideInNamespaceStartingWith("App.Application.DTOs") // <-- Fixed here
                .GetResult();

            var misplacedDtos = result.FailingTypes != null
                ? string.Join(Environment.NewLine, result.FailingTypes.Select(t => $"  - {t.FullName}"))
                : string.Empty;

            result.IsSuccessful.Should().BeTrue(
                $"All Data Transfer Objects should be strictly organized in the Application layer DTO folders. Misplaced DTOs found:\n{misplacedDtos}");
        }

        [Fact]
        public void Endpoints_Should_HaveMinimalApiDependenciesOnly()
        {
            // Arrange: We use reflection to find the Minimal API static classes
            // We can't directly use typeof() if we don't reference the Server assembly directly here, 
            // but we added it as a project reference so we can scan the loaded domain assemblies.
            var serverAssembly = System.Reflection.Assembly.Load("App.Server");

            // Act: Any class ending in "Endpoints" should be static (Standard Minimal API practice)
            var result = Types.InAssembly(serverAssembly)
                .That()
                .HaveNameEndingWith("Endpoints")
                .Should()
                .BeStatic()
                .GetResult();

            // Assert
            result.IsSuccessful.Should().BeTrue("All Minimal API endpoint files (like AuthEndpoints) must be static classes.");
        }
    }
}
