using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Features.Sheets.Dtos;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Sheets.GetSheet;

[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]

public record GetSheetQuery(Guid Id) : IRequest<SheetDetailsDto>;
