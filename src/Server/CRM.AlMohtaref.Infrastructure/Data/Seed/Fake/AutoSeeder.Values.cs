using System.Reflection;
using System.Runtime.CompilerServices;
using Bogus;
using CRM.AlMohtaref.Domain.Enums;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;

using CRM.AlMohtaref.Infrastructure.Data.Seed.Users;

namespace CRM.AlMohtaref.Infrastructure.Data.Seed;

internal sealed partial class AutoSeeder
{
    // ---------------------------------------------------------------- values

    private object? MakeValue(IEntityType et, IProperty p, int i, string account, bool unique)
    {
        var t = Nullable.GetUnderlyingType(p.ClrType) ?? p.ClrType;
        var n = p.Name.ToLowerInvariant();
        var entity = et.ClrType.Name;

        // sane defaults: active users, never locked out, nothing deleted
        if (n.Contains("lockout")) return null;
        if (n.Contains("failed") && (t == typeof(int) || t == typeof(long) || t == typeof(short))) return Convert.ChangeType(0, t);
        if (n.Contains("deleted")) return t == typeof(bool) ? (object)false : null;
        if (t == typeof(bool) && (n == "isactive" || n == "active" || n == "isenabled" || n == "enabled")) return true;

        if (t == typeof(string))
        {
            if (n == "name" && SeedRules.Lookups.TryGetValue(entity, out var names))
                return names[i % names.Length];

            if (n.Contains("password")) return _passwordHash;

            if (n == "title" && SeedRules.Titles.TryGetValue(entity, out var titles))
                return titles[i % titles.Length];

            string s;
            var exact = false; // already unique, no suffix needed

            if (n.Contains("accountname") || n.Contains("username") || n == "login") { s = account; exact = true; }
            else if (n.Contains("email")) { s = account + "@almohtaref.local"; exact = true; }
            else if (n.Contains("phone") || n.Contains("mobile")) { s = "09" + (31000000 + i * 137911).ToString("00000000"); exact = true; }
            else if (n.Contains("spreadsheetId") || n.Contains("link")) { s = "https://example.com/seed-" + (i + 1); exact = true; }
            else if (n == "fullname") s = entity is "User" or "Person" && i == 0 ? AdminSeedRules.FullName : _f.Name.FullName();
            else if (n.Contains("firstname")) s = _f.Name.FirstName();
            else if (n.Contains("lastname") || n.Contains("familyname")) s = _f.Name.LastName();
            else if (n.Contains("address")) s = _f.Address.StreetAddress();
            else if (n.Contains("description") || n.Contains("note") || n.Contains("comment") || n.Contains("message")) s = SeedRules.SampleText + " " + (i + 1);
            else if (n.Contains("name") || n.Contains("title")) s = _f.Lorem.Word() + " " + (i + 1);
            else s = _f.Lorem.Sentence(3);

            if (unique && !exact) s += " " + (i + 1);

            var max = p.GetMaxLength();
            return max.HasValue && s.Length > max.Value ? s[..max.Value] : s;
        }

        if (t == typeof(Guid)) return StableGuid(entity + "." + p.Name, i);
        if (t == typeof(int)) return unique ? i + 1 : _f.Random.Int(1, 100);
        if (t == typeof(long)) return unique ? (long)(i + 1) : _f.Random.Long(1, 1000);
        if (t == typeof(short)) return (short)(unique ? i + 1 : _f.Random.Int(1, 100));
        if (t == typeof(byte)) return (byte)(unique ? i + 1 : _f.Random.Int(1, 100));
        if (t == typeof(decimal)) return Math.Round(_f.Random.Decimal(100, 5000), 2);
        if (t == typeof(double)) return Math.Round(_f.Random.Double(1, 1000), 2);
        if (t == typeof(float)) return (float)Math.Round(_f.Random.Double(1, 1000), 2);
        if (t == typeof(bool)) return _f.Random.Bool();
        // dates are relative to a FIXED reference date, so they are the same on every run
        if (t == typeof(DateTime)) return _f.Date.Recent(90, RefDate);
        if (t == typeof(DateTimeOffset)) return new DateTimeOffset(_f.Date.Recent(90, RefDate));
        if (t == typeof(DateOnly)) return DateOnly.FromDateTime(_f.Date.Recent(90, RefDate));
        if (t == typeof(TimeOnly)) return TimeOnly.FromDateTime(_f.Date.Recent(1, RefDate));
        if (t == typeof(TimeSpan)) return TimeSpan.FromMinutes(_f.Random.Int(1, 600));
        if (t == typeof(byte[])) return _f.Random.Bytes(16);

        // lead statuses: every status is represented, and every campaign gets a MIX of statuses.
        // Leads go round-robin over the campaigns (row % campaigns), so a plain "i % 10" would give all the
        // leads of one campaign the same status. The shift (i / 10) breaks that link.
        if (t.IsEnum && t.Name == "LeadStatus")
        {
            var statuses = Enum.GetValues(t);
            return statuses.GetValue((i + i / 10) % statuses.Length);
        }

        if (t.IsEnum)
        {
            var all = Enum.GetValues(t);
            return all.GetValue(_f.Random.Int(0, all.Length - 1));
        }

        return null; // complex types: left to the entity default
    }
}
