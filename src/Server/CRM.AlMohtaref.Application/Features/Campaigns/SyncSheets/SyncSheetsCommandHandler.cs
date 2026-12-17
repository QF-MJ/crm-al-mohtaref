using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Forms;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Campaigns.SyncSheets;

public class SyncSheetsCommandHandler(ICampaignRepository campaignRepository, IGoogleSheetsService googleSheetsService,
    IQuestionRepository questionRepository, IQuestionSheetRepository questionSheetRepository, ISheetRepository sheetRepository,
    IUnitOfWork unitOfWork)

    : IRequestHandler<SyncSheetsCommand>
{
    public async Task Handle(SyncSheetsCommand request, CancellationToken ct)
    {
        var campaign = await campaignRepository.GetByIdAsync(request.CampaignId, ct);

        if (campaign == null)
        {
            throw new NotFoundException("الحملة غير موجودة");
        }

        if (string.IsNullOrEmpty(campaign.SpreadsheetId))
        {
            throw new BadRequestException("معرّف ملف Google Sheets غير مرتبط بهذه الحملة");
        }

        var sheetNames = await googleSheetsService.GetSheetNames(campaign.SpreadsheetId, ct);
        if(sheetNames == null)
        {
            return;
        }

        var newSheetNames = campaign.GetNewSheetNames(sheetNames);

        if (!newSheetNames.Any())
        {
            return;
        }

        var sheetQuestions = await googleSheetsService.GetQuestionsBatchAsync(campaign.SpreadsheetId, newSheetNames.ToList(), ct);

        sheetQuestions = sheetQuestions.ToDictionary(
                                s => s.Key,
                                s => (IList<string>)s.Value
                                    .Where(q => !string.IsNullOrWhiteSpace(q))
                                    .Select(q => q.Trim())
                                    .Distinct(StringComparer.OrdinalIgnoreCase)
                                    .ToList()
                            );

        var questions = sheetQuestions.Values
            .SelectMany(q => q)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var existingQuestions = await questionRepository.GetMatchedQuestionsAsync(request.CampaignId, questions, ct);

        foreach (var sheet in sheetQuestions)
        {
            var newSheet = new Sheet(Guid.NewGuid(), sheet.Key, request.CampaignId);
            sheetRepository.Add(newSheet);

            foreach (string question in sheet.Value)
            {
                Guid questionId;
                Guid? optionSetId = null;
                Guid? configurationId = null;

                if (existingQuestions.TryGetValue(question, out var matched))
                {
                    questionId = matched.Question.Id;
                    optionSetId = matched.OptionSetId;
                    configurationId = matched.ConfigurationId;
                }
                else
                {
                    var newQuestion = new Question(Guid.NewGuid(), question);
                    questionRepository.Add(newQuestion);
                    existingQuestions.Add(question, new IQuestionRepository.MatchedQuestionResult(newQuestion, optionSetId, configurationId));

                    questionId = newQuestion.Id;
                }

                var questionSheet = new QuestionSheet(questionId, newSheet.Id, configurationId, optionSetId);
                questionSheetRepository.Add(questionSheet);
            }
        }

        await unitOfWork.SaveChangesAsync(ct);

    }
}
