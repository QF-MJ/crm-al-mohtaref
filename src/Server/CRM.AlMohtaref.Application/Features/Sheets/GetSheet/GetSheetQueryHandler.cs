using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Sheets.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Sheets.GetSheet;

public class GetSheetQueryHandler(ISheetRepository sheetRepository)
    : IRequestHandler<GetSheetQuery, SheetDetailsDto>
{
    public async Task<SheetDetailsDto> Handle(GetSheetQuery request, CancellationToken cancellationToken)
    {
        var sheet = await sheetRepository.GetDetailAsync(request.Id, cancellationToken);

        if(sheet == null)
        {
            throw new NotFoundException("الشيت غير موجود");
        }

        return sheet;
    }
}
