namespace CRM.AlMohtaref.Domain.Entities.Campaigns;

public enum LeadStatus
{
    New = 1,
    Contacting = 2,
    ContactFailed = 3,
    Responded = 4,
    FollowingUp = 5,
    FollowUpFailed = 6,
    Confirming = 7,
    Confirmed = 8,
    Assigning = 9,
    Assigned = 10,
    Interested = 11,
    WaitingForPayment = 12,
    ContactLater = 13,
    ThinkingTime = 14,
    TimeObjection = 15,
    NeedsDiscount = 16,
    NeedsInstallment = 17,
    NextCourse = 18
}
