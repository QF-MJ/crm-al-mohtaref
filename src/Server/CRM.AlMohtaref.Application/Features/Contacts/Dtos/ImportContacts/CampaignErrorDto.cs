namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

public record CampaignErrorDto(
    Guid CampaignId,
    string CampaignTitle,
    string ErrorMessage
);
