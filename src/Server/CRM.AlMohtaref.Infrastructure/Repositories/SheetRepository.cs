using CRM.AlMohtaref.Application.Features.Sheets.Dtos;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Questions;
using CRM.AlMohtaref.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace CRM.AlMohtaref.Infrastructure.Repositories;

public class SheetRepository(AppDbContext context) : ISheetRepository
{
    public async Task<SheetDetailsDto?> GetDetailAsync(Guid id, CancellationToken ct = default)
    {
        return await context.Sheets
            .AsNoTracking()
            .Where(s => s.Id == id)
            .Select(s => new SheetDetailsDto(
                s.Id,
                s.Name,
                s.QuestionSheets.Select(qs => new SheetQuestionDto(
                    qs.Question.Id,
                    qs.Question.Text,
                    qs.Configuration != null ? qs.Configuration.Type : null,
                    qs.Configuration != null ? qs.Configuration.Target : null,
                    qs.Configuration != null ? qs.Configuration.FieldId : null,
                    qs.Configuration != null && qs.Configuration.Field != null
                        ? qs.Configuration.Field.DisplayName
                        : null,
                    qs.OptionSet != null
                        ? qs.OptionSet.Items.Select(osi => new SheetQuestionOptionDto(
                            osi.Option.Id,
                            osi.Option.OptionText,
                            osi.Option.OptionTags.Select(ot => new SheetOptionTagDto(
                                ot.Tag.Id,
                                ot.Tag.Name
                            )).ToList()
                        )).ToList()
                        : null
                )).ToList()
            ))
            .FirstOrDefaultAsync(ct);
    }


    public void Add(Sheet sheet)
    {
        context.Sheets.Add(sheet);
    }
}
