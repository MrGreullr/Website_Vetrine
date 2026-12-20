using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;

namespace App.Application.Security
{
    /// <summary>
    /// Centralized registry for all platform permissions.
    /// This acts as the single source of truth to prevent typos and allows easy reflection for the UI.
    /// </summary>
    public static class Permissions
    {
        public static class Users
        {
            public const string View = "Permissions.Users.View";
            public const string Create = "Permissions.Users.Create";
            public const string Edit = "Permissions.Users.Edit";
            public const string Delete = "Permissions.Users.Delete";
        }

        public static class Roles
        {
            public const string View = "Permissions.Roles.View";
            public const string Create = "Permissions.Roles.Create";
            public const string Edit = "Permissions.Roles.Edit";
            public const string Delete = "Permissions.Roles.Delete";
        }
        public static class Audits
        {
            public const string View = "Permissions.Audits.View";
            public const string Create = "Permissions.Audits.Create";
            public const string Edit = "Permissions.Audits.Edit";
            public const string Delete = "Permissions.Audits.Delete";
            public const string VerifyLedger = "Permissions.Audits.VerifyLedger";
        }
        public static class Security
        {
            public const string View = "Permissions.Security.View";
            public const string ManageKey = "Permissions.Security.ManageKey";
            public const string RevokeSessions = "Permissions.Security.RevokeSessions";
        }
        public static class Media
        {
            public const string View = "Permissions.Media.View";
            public const string Create = "Permissions.Media.Create";
            public const string Upload = "Permissions.Media.Upload";
            public const string Edit = "Permissions.Media.Edit";
            public const string Delete = "Permissions.Media.Delete";
            public const string Archive = "Permissions.Media.Archive";
        }
        public static class Settings
        {
            public const string View = "Permissions.Settings.View";
            public const string Edit = "Permissions.Settings.Edit";
        }

        public static class Notifications
        {
            public const string View = "Permissions.Notifications.View";
            public const string Edit = "Permissions.Notifications.Edit";
            public const string Delete = "Permissions.Notifications.Delete";
        }

        public static class VisitorSubmissions
        {
            public const string View = "Permissions.VisitorSubmissions.View";
            public const string Edit = "Permissions.VisitorSubmissions.Edit";
            public const string Delete = "Permissions.VisitorSubmissions.Delete";
        }
        public static class Catalog
        {
            public const string View = "Permissions.Catalog.View";
            public const string Create = "Permissions.Catalog.Create";
            public const string Edit = "Permissions.Catalog.Edit";
            public const string Delete = "Permissions.Catalog.Delete";
        }
        /// <summary>
        /// Dynamically retrieves all defined permissions using Reflection.
        /// Grouped by module name (derived from the inner class name) for elegant UI presentation.
        /// </summary>
        public static Dictionary<string, List<string>> GetAllGroupedPermissions()
        {
            var grouped = new Dictionary<string, List<string>>();
            var nestedTypes = typeof(Permissions).GetNestedTypes(BindingFlags.Public | BindingFlags.Static);

            foreach (var type in nestedTypes)
            {
                var fields = type.GetFields(BindingFlags.Public | BindingFlags.Static | BindingFlags.FlattenHierarchy)
                                 .Where(f => f.IsLiteral && !f.IsInitOnly && f.FieldType == typeof(string));

                var permissionValues = fields.Select(f => (string)f.GetValue(null)!).ToList();
                if (permissionValues.Any())
                {
                    grouped.Add(type.Name, permissionValues);
                }
            }

            return grouped;
        }

        /// <summary>
        /// Retrieves a flat list of all permission strings defined in the system.
        /// </summary>
        public static List<string> GetAllFlatPermissions()
        {
            return GetAllGroupedPermissions().Values.SelectMany(x => x).ToList();
        }
    }
}
