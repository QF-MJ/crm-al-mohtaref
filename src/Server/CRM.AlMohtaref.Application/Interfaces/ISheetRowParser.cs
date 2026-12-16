using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

namespace CRM.AlMohtaref.Application.Interfaces;

public interface ISheetRowParser
{
    ParsedRow Parse(SheetMap map, IReadOnlyList<string> cells, int rowNumber);
}