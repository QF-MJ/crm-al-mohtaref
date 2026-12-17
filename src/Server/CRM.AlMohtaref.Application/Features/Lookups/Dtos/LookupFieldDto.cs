using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Features.Lookups.Dtos;

public sealed record LookupFieldDto(Guid Id, string Name, QuestionTarget? Target);