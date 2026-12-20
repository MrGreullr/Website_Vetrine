using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Sockets;
using System.Text;

namespace App.Application.Security
{
    public static class SafeUrlValidator
    {
        public static async Task<bool> IsPublicUrlAsync(Uri uri, CancellationToken ct = default)
        {
            if (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)
                return false;

            try
            {
                var addresses = await Dns.GetHostAddressesAsync(uri.Host, ct);
                if (addresses.Length == 0) return false;

                return addresses.All(IsPublicIp);
            }
            catch
            {
                return false; // Unresolvable hosts
            }
        }

        public static bool IsPublicIp(IPAddress ip)
        {
            if (IPAddress.IsLoopback(ip) || ip.Equals(IPAddress.Any) || ip.Equals(IPAddress.IPv6Any))
                return false;

            if (ip.IsIPv4MappedToIPv6)
                ip = ip.MapToIPv4();

            var bytes = ip.GetAddressBytes();

            if (ip.AddressFamily == AddressFamily.InterNetwork)
            {
                // 0.0.0.0/8
                if (bytes[0] == 0) return false;
                // 10.0.0.0/8
                if (bytes[0] == 10) return false;
                // 172.16.0.0/12
                if (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31) return false;
                // 192.168.0.0/16
                if (bytes[0] == 192 && bytes[1] == 168) return false;
                // 169.254.0.0/16 (Link-local)
                if (bytes[0] == 169 && bytes[1] == 254) return false;

                return true;
            }

            if (ip.AddressFamily == AddressFamily.InterNetworkV6)
            {
                // fe80::/10 (Link-local)
                if (ip.IsIPv6LinkLocal) return false;
                // fc00::/7 (Unique Local Address)
                if ((bytes[0] & 0xFE) == 0xFC) return false;

                return true;
            }

            return false;
        }
    }
}
