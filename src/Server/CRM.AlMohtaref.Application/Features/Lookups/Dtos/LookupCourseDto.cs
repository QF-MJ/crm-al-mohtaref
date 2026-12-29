using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Application.Features.Lookups.Dtos;

public sealed record LookupCourseDto(Guid courseId, String courseName , DateOnly startTime);