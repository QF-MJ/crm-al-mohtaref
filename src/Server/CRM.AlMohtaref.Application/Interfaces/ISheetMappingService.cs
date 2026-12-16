using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface ISheetMappingService
{
    // matches the header row of a sheet with the questions configured for it
    SheetMap Build(IReadOnlyList<string> headers, IReadOnlyList<QuestionMappingDto> mappings);
}