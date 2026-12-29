using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using MediatR;

using Role = CRM.AlMohtaref.Domain.Enums.Role;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetUsers;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Employee, Department = "المبيعات")]
public sealed record GetCoursesQuery(Guid CampaignId) : IRequest<IEnumerable<LookupCourseDto>>;
