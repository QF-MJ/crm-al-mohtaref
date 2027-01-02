using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail.ContactSection;

namespace CRM.AlMohtaref.Application.Features.Dashboard.Dtos;

public class DashboardCustomerServiceDto : ContactCustomerServiceOverviewDto
{
    public List<KeyCountDto> ByType { get; set; } = [];
}
