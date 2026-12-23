using System.Reflection;
using CRM.AlMohtaref.Domain.Entities.Issues;
using CRM.AlMohtaref.Domain.Enums;
using static CRM.AlMohtaref.Application.Interfaces.Repositories.IIssueRepository;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues;

// Shared builders for the Issues handler tests.
internal static class IssueTestHelpers
{
    public const string CustomerService = "خدمة العملاء";

    /// An issue in the requested state (status / note are set through the domain methods).
    public static Issue NewIssue(Guid? createdBy = null, IssueStatus status = IssueStatus.Open, string? note = null)
    {
        var issue = Issue.Create("عنوان", "وصف", IssueType.Student, createdBy ?? Guid.NewGuid());

        if (status != IssueStatus.Open)
            issue.ChangeStatus(status);

        if (note is not null)
            issue.UpdateResolutionNote(note);

        return issue;
    }

    /// Builds IIssueRepository.IssueWithAssignee by reflection so the tests do not depend on its exact shape
    /// (record / class, ctor / init properties). If its shape changes, adjust only this method.
    public static IssueWithAssignee WithAssignee(Issue issue, Guid? assignedUserId)
    {
        var type = typeof(IssueWithAssignee);

        object? Map(Type t) =>
            t == typeof(Issue) ? issue
            : t == typeof(Guid?) ? assignedUserId
            : t == typeof(Guid) ? assignedUserId ?? Guid.Empty
            : t.IsValueType ? Activator.CreateInstance(t) : null;

        var ctor = type.GetConstructors().OrderByDescending(c => c.GetParameters().Length).FirstOrDefault();
        if (ctor is not null && ctor.GetParameters().Length > 0)
            return (IssueWithAssignee)ctor.Invoke(ctor.GetParameters().Select(p => Map(p.ParameterType)).ToArray());

        var instance = Activator.CreateInstance(type)!;
        foreach (var prop in type.GetProperties(BindingFlags.Public | BindingFlags.Instance))
        {
            if (prop.CanWrite && (prop.PropertyType == typeof(Issue) || prop.PropertyType == typeof(Guid?) || prop.PropertyType == typeof(Guid)))
                prop.SetValue(instance, Map(prop.PropertyType));
        }
        return (IssueWithAssignee)instance;
    }
}
