namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos;

public class ContactItemDto
{
    public Guid Id { get; set; }

    public string Name { get; set; }

    public List<ContactStudentItemDto> Students { get; set; }
}

