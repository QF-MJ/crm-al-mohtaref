using CRM.AlMohtaref.Domain.Entities.Questions;

namespace CRM.AlMohtaref.Application.Features.Lookups.Dtos;

public sealed record LookupFieldDto(Guid Id, string Name, QuestionTarget? Target);