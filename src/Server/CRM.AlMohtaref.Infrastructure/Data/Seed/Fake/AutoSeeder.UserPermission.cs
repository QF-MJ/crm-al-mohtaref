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
    // UserPermission.Role is an enum (NOT a foreign key), so FirstRow / FirstRowOnly cannot reach it.
    //  - row 0 (the admin) is (Manager, Administration) and nobody else may have that combination
    //  - rows 1..(users - 1) are the FIRST permission of every other user (department = round-robin):
    //    the first user found in each department (administration excluded) is its Manager,
    //    everybody else is an Employee
    //  - the remaining rows are a SECOND permission (Employee) in the next department for the first users;
    //    a user who is already a manager skips it, so a manager never also works as an employee
    // This gives every department (but administration) one manager + several employees, which the tasks need.
    // false = skip this row
    private bool ApplyPermissionRules(IEntityType et, Dictionary<IProperty, object?> values, int i)
    {
        var roleProp = et.GetProperties().FirstOrDefault(p => p.Name == "Role");
        var deptIdProp = et.GetProperties().FirstOrDefault(p => p.Name == "DepartmentId");
        var userIdProp = et.GetProperties().FirstOrDefault(p => p.Name == "UserId");
        var deptRows = RowsOf("Department");

        if (roleProp != null && deptIdProp != null && deptRows.Count > 0)
        {
            var adminDeptId = deptRows
                .FirstOrDefault(r => r.GetValueOrDefault("Name") as string == AdminSeedRules.Department)
                ?.GetValueOrDefault("Id") as Guid?;

            var userCount = RowsOf("User").Count;
            var secondary = i >= userCount;

            Guid? userId = userIdProp != null && values.TryGetValue(userIdProp, out var userObj) && userObj is Guid userGuid
                ? userGuid
                : null;

            if (secondary)
                values[deptIdProp] = deptRows[(i + 1) % deptRows.Count]["Id"];

            Guid? deptId = values.TryGetValue(deptIdProp, out var deptObj) && deptObj is Guid deptGuid
                ? deptGuid
                : null;

            if (i == 0 && adminDeptId.HasValue)
            {
                values[roleProp] = Role.Manager;
                values[deptIdProp] = adminDeptId.Value;
                if (userId.HasValue) _managerUsers.Add(userId.Value);
            }
            else if (secondary)
            {
                if (userId.HasValue && _managerUsers.Contains(userId.Value)) return false; // managers have no second permission
                values[roleProp] = Role.Employee;
            }
            else if (deptId.HasValue && deptId != adminDeptId && _managedDepartments.Add(deptId.Value))
            {
                values[roleProp] = Role.Manager;
                if (userId.HasValue) _managerUsers.Add(userId.Value);
            }
            else
            {
                values[roleProp] = Role.Employee;
            }
        }

        return true;
    }
}
