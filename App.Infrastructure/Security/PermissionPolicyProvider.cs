using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.Options;
using System;
using System.Collections.Generic;
using System.Text;

namespace App.Infrastructure.Security
{
    /// <summary>
    /// Dynamically generates Authorization Policies. 
    /// If an endpoint requests a policy starting with "Permissions.", this provider builds it on the fly.
    /// </summary>
    public class PermissionPolicyProvider : DefaultAuthorizationPolicyProvider
    {
        public PermissionPolicyProvider(IOptions<AuthorizationOptions> options) : base(options)
        {
        }

        public override async Task<AuthorizationPolicy?> GetPolicyAsync(string policyName)
        {
            // Check if the policy name matches our custom "Permissions." prefix
            if (policyName.StartsWith("Permissions.", StringComparison.OrdinalIgnoreCase))
            {
                var policy = new AuthorizationPolicyBuilder();
                policy.AddRequirements(new PermissionRequirement(policyName));
                return policy.Build();
            }

            // Fallback to default policies (like standard [Authorize(Roles = "Admin")])
            return await base.GetPolicyAsync(policyName);
        }
    }
}
