
namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.ContactSection;

public class ContactOverviewDto
{
    public ContactSalesOverviewDto? Sales { get; set; }

    public ContactCustomerServiceOverviewDto? CustomerService { get; set; }
}