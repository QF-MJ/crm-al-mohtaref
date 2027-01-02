namespace CRM.AlMohtaref.Infrastructure.Data.Seed.Common;

// Same key + index = same Guid, so ids survive a database rebuild.
internal static class SeedIds
{
    public static Guid Create(string key, int i)
    {
        var bytes = System.Security.Cryptography.MD5.HashData(System.Text.Encoding.UTF8.GetBytes(key + ":" + i));
        return new Guid(bytes);
    }
}
