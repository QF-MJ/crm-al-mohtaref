using CRM.AlMohtaref.Api.Contracts.Common;
using CRM.AlMohtaref.Application.Features.Courses.GetCoursesPage;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Api.Contracts.Features.Courses;

public sealed record GetCoursesRequest(string? Name = null, 
     int? Days = null , bool? HasCapacity = null , bool? IsFinished = null , bool? IsGoingOn = null)
    : PagedRequest
{
    public GetCoursesPageQuery ToQuery() => new(
        PageNumber,
        Name,
        Days,
        HasCapacity,
        IsFinished,
        IsGoingOn
    );
}
