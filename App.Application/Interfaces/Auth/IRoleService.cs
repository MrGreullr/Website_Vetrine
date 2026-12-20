// File: App.Application/Interfaces/Auth/IRoleService.cs
using App.Application.DTOs.Auth;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace App.Application.Interfaces.Auth
{
    public interface IRoleService
    {
        Task<IEnumerable<RoleDto>> GetAllRolesAsync();
        Task<RoleDto> CreateRoleAsync(CreateRoleDto request);
        Task UpdateRoleAsync(Guid roleId, UpdateRoleDto request);
        Task DeleteRoleAsync(Guid roleId);
        Task<RolePermissionsDto> GetRolePermissionsAsync(Guid roleId);
        Task UpdateRolePermissionsAsync(Guid roleId, UpdateRolePermissionsDto request);
        Task<Dictionary<string, List<string>>> GetAllAvailablePermissionsAsync();
    }
}