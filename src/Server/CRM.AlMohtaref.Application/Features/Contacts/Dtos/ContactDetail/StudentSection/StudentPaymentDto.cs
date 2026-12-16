namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.StudentSection;

public record StudentPaymentDto(
    Guid Id,
    decimal Amount,
    string CreatedByUserName,
    string ReceiptUrl
);
