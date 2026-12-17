using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

namespace CRM.AlMohtaref.Application.Interfaces.Services;

public interface ISheetMappingService
{
    SheetMap Build(IReadOnlyList<string> headers, IReadOnlyList<QuestionMappingDto> mappings);
}