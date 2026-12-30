using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Enrolment.CreatePayment;

[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]
[AuthorizePermissions(Role = Role.Manager, Department = "المبيعات")]
[AuthorizePermissions(Role = Role.Employee, Department = "المبيعات")]

public record CreatePaymentCommand(
    Guid CourseId,
    Guid StudentId,
    decimal TotalPayment = 0
) : IRequest<Guid>;