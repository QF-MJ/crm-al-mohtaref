using System.Text.Json.Serialization;

namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.StudentSection;

public record StudentEnrollmentDto(
    Guid Id,
    Guid CourseId,
    string CourseName,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    List<StudentPaymentDto>? Payments,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    decimal? TotalPayment,
    string CreatedByUserName
);
