using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using MediatR;

using Role = CRM.AlMohtaref.Domain.Enums.Role;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetUsers;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager, Department = "التوجيه الأكاديمي")]
[AuthorizePermissions(Role = Role.Manager, Department = "خدمة العملاء")]
public sealed record GetUsersQuery(Guid ManagerId, Guid? DepartmentId = null) : IRequest<IEnumerable<LookupItemDto>>;

