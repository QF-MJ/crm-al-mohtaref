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
    // ---------------------------------------------------------------- model

    private static bool IsSeedable(IEntityType et)
    {
        // Entities with dedicated seeders must never be generated automatically.
        return et.ClrType.Name is not (
                   "Field"
                   or "QuestionConfiguration"
                   or "Option"
                   or "OptionSet"
                   or "OptionSetItem"
                   or "OptionTag"
                   or "Question"
                   or "Sheet"
                   or "QuestionSheet"
                   or "UserRefreshToken"
                   or "Task"
                   or "StudentTask"
                   or "Issue"
               )
               && !et.IsOwned()
               && !et.ClrType.IsAbstract
               && et.BaseType == null
               && !et.HasSharedClrType
               && et.FindPrimaryKey() != null
               && et.GetTableName() != null
               && et.GetViewName() == null;
    }

    // parents first (required FKs). A required FK that closes a circle is stored in _backEdges.
    private List<IEntityType> Sort(List<IEntityType> all)
    {
        var result = new List<IEntityType>();
        var state = new Dictionary<IEntityType, int>();

        void Visit(IEntityType e)
        {
            state[e] = 1;

            foreach (var fk in e.GetForeignKeys())
            {
                var parent = fk.PrincipalEntityType;
                if (parent == e || !fk.IsRequired || !all.Contains(parent)) continue;

                if (state.TryGetValue(parent, out var s))
                {
                    if (s == 1) _backEdges.Add(fk);
                    continue;
                }

                Visit(parent);
            }

            state[e] = 2;
            result.Add(e);
        }

        foreach (var e in all.OrderBy(x => x.Name))
            if (!state.ContainsKey(e))
                Visit(e);

        // Second pass: optional FKs must also see their parents already seeded (ContactTag -> Contact / Student),
        // otherwise both optional FKs stay null. An optional edge is added only when it cannot create a cycle.
        var deps = all.ToDictionary(e => e, _ => new HashSet<IEntityType>());

        foreach (var e in all)
            foreach (var fk in e.GetForeignKeys())
                if (fk.IsRequired && !_backEdges.Contains(fk) && fk.PrincipalEntityType != e && all.Contains(fk.PrincipalEntityType))
                    deps[e].Add(fk.PrincipalEntityType);

        bool DependsOn(IEntityType from, IEntityType target, HashSet<IEntityType> visited)
        {
            if (!visited.Add(from)) return false;
            foreach (var d in deps[from])
                if (d == target || DependsOn(d, target, visited))
                    return true;
            return false;
        }

        foreach (var e in all.OrderBy(x => x.Name))
            foreach (var fk in e.GetForeignKeys())
            {
                var parent = fk.PrincipalEntityType;
                if (fk.IsRequired || parent == e || !all.Contains(parent) || deps[e].Contains(parent)) continue;
                if (!DependsOn(parent, e, new HashSet<IEntityType>()))
                    deps[e].Add(parent);
            }

        var ordered = new List<IEntityType>();
        var emitted = new HashSet<IEntityType>();

        void Emit(IEntityType e)
        {
            if (!emitted.Add(e)) return;
            foreach (var d in deps[e].OrderBy(x => x.Name))
                Emit(d);
            ordered.Add(e);
        }

        foreach (var e in all.OrderBy(x => x.Name))
            Emit(e);

        return ordered;
    }

    private int RowsFor(IEntityType et, HashSet<IEntityType>? stack = null)
    {
        if (_rowCache.TryGetValue(et, out var cached)) return cached;

        var name = et.ClrType.Name;
        var configured = SeedRules.Lookups.TryGetValue(name, out var lookup) ? lookup.Length
            : SeedRules.RowCounts.TryGetValue(name, out var n) ? n
            : SeedRules.DefaultRows;

        stack ??= new HashSet<IEntityType>();
        if (!stack.Add(et)) return configured;

        // a one-to-one child needs its own parent row
        var demand = 0;
        foreach (var child in _seedable)
        {
            if (child == et) continue;
            if (child.GetForeignKeys().Any(k => IsExclusive(k) && !k.IsOwnership && k.PrincipalEntityType == et && !IsAudit(k)))
                demand += RowsFor(child, stack);
        }

        stack.Remove(et);
        return _rowCache[et] = Math.Max(configured, demand);
    }

    private static bool IsAudit(IForeignKey fk)
    {
        return fk.Properties.Any(p =>
        {
            var n = p.Name.ToLowerInvariant();
            return n.StartsWith("createdby") || n.StartsWith("updatedby") || n.StartsWith("modifiedby");
        });
    }

    // one-to-one FKs, and FKs like Contacts.PersonId -> People.PersonId (same name as the parent key):
    // the child "is a" person, so every parent row is used by at most one child row.
    private static bool IsExclusive(IForeignKey fk)
    {
        if (fk.IsUnique) return true;

        return fk.Properties.Count == 1
               && fk.Properties[0].Name != "Id"
               && fk.Properties[0].Name == fk.PrincipalKey.Properties[0].Name;
    }

    private HashSet<int> Used(IEntityType et)
    {
        if (!_used.TryGetValue(et, out var set)) _used[et] = set = new HashSet<int>();
        return set;
    }

    // row = index of the child row. Normal FKs go round-robin over the parent rows, so every parent
    // is used (every user gets a permission, every track a campaign...) before any parent repeats.
    private Row Pick(IForeignKey fk, List<Row> parents, int row = 0)
    {
        if (IsAudit(fk)) return parents[0];

        if (IsExclusive(fk))
        {
            var used = Used(fk.PrincipalEntityType);
            for (var k = 0; k < parents.Count; k++)
                if (used.Add(k)) return parents[k];

            throw new InvalidOperationException("Seed: not enough " + fk.PrincipalEntityType.ClrType.Name + " rows for a one-to-one relation.");
        }

        return parents[row % parents.Count];
    }
}
