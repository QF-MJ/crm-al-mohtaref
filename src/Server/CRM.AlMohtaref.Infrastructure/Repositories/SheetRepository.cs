using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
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
                    qs.Question.Configuration != null ? qs.Question.Configuration.Type : null,
                    qs.Question.Configuration != null ? qs.Question.Configuration.Target : null,
                    qs.Question.Configuration != null ? qs.Question.Configuration.FieldId : null,
                    qs.Question.Configuration != null && qs.Question.Configuration.Field != null
                        ? qs.Question.Configuration.Field.DisplayName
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

    // For each sheet: its questions, how each one is handled, and the tags of every option.
    public async Task<Dictionary<Guid, List<QuestionMappingDto>>> GetMappingsBySheetIdsAsync(IEnumerable<Guid> sheetIds, CancellationToken ct = default)
    {
        var ids = sheetIds.Distinct().ToList();

        var rows = await context.QuestionSheets
            .AsNoTracking()
            .Where(qs => ids.Contains(qs.SheetId) && qs.Question.Configuration != null)
            .Select(qs => new
            {
                qs.SheetId,
                qs.Question.Text,
                qs.Question.Configuration.Type,
                qs.Question.Configuration.Target,
                FieldName = qs.Question.Configuration.Field != null ? qs.Question.Configuration.Field.Name : null,
                Options = qs.OptionSet == null
                    ? null
                    : qs.OptionSet.Items
                        .Select(i => new
                        {
                            i.Option.OptionText,
                            TagIds = i.Option.OptionTags.Select(t => t.TagId).ToList()
                        })
                        .ToList()
            })
            .ToListAsync(ct);

        return rows
            .GroupBy(r => r.SheetId)
            .ToDictionary(
                g => g.Key,
                g => g.Select(r => new QuestionMappingDto(
                    r.Text,
                    r.Type,
                    r.Target,
                    r.FieldName,
                    (r.Options ?? []).Select(o => new OptionMappingDto(o.OptionText, o.TagIds)).ToList()
                )).ToList());
    }

    public void Add(Sheet sheet)
    {
        context.Sheets.Add(sheet);
    }
}