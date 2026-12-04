using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Domain.Entities.Tasks;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetActiveTasks;

[AuthorizePermisions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermisions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermisions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermisions(Role = Role.Manager, Department = "التوجيه الأكاديمي")]
[AuthorizePermisions(Role = Role.Manager, Department = "خدمة العملاء")]

public sealed record GetActiveTasksQuery(TaskType Type) : IRequest<IEnumerable<LookupItemDto>>;
