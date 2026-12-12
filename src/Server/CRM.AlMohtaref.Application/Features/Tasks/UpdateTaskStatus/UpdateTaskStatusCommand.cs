
using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Tasks
{

    [AuthorizePermisions(Role = Role.Manager, Department = "الإدارة")]
    [AuthorizePermisions(Role = Role.Manager, Department = "المبيعات")]
    [AuthorizePermisions(Role = Role.Manager, Department = "التسويق")]
    [AuthorizePermisions(Role = Role.Manager, Department = "التوجيه الأكاديمي")]
    [AuthorizePermisions(Role = Role.Manager, Department = "خدمة العملاء")]
    public sealed record UpdateTaskStatusCommand(
        Guid TaskId,
        Domain.Entities.Tasks.TaskStatus Status) : IRequest;
}
