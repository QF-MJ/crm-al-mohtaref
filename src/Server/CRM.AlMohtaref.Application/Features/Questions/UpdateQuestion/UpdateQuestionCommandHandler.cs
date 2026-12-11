using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Questions.UpdateQuestion;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Questions;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Questions;

public class UpdateQuestionCommandHandler(IQuestionSheetRepository questionCampaignRepository, IQuestionConfigurationRepository configurationRepository,
    IOptionRepository optionRepository, IOptionSetRepository optionSetRepository, IOptionSetHashService hashService, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateQuestionCommand>
{
    public async Task Handle(UpdateQuestionCommand request, CancellationToken cancellationToken)
    {
        // Ensure the question is linked to the specified campaign sheet
        var link = await questionCampaignRepository
            .GetBySheetAndQuestionAsync(request.SheetId, request.QuestionId, cancellationToken);

        if (link == null)
        {
            throw new NotFoundException($"السؤال {request.QuestionId} غير مرتبط بالشيت {request.SheetId}");
        }

        // Resolve the matching question configuration
        var configurationId = await configurationRepository
            .FindIdAsync(request.Type, request.Target, request.FieldId, cancellationToken);

        if(configurationId == null)
        {
            throw new NotFoundException($"لا توجد إعدادات مطابقة للسؤال {request.QuestionId}");
        }

        // Prevent modifying configuration if the question is shared with other sheets
        if (link.IsConfigurationChanged(configurationId.Value)
            && await questionCampaignRepository.IsUsedByOtherSheetsAsync(request.SheetId, request.QuestionId, cancellationToken))
        {
            throw new ConflictException($"لا يمكن تغيير إعدادات سؤال مرتبط ب sheets أخرى: {request.QuestionId}");
        }

        var oldOptionSet = link.OptionSet;

        Guid? newOptionSetId = null;

        // Resolve or create the option set for non-text questions
        if (request.Type != QuestionType.Text && request.Type != QuestionType.Skip)
        {
            newOptionSetId = await ResolveOptionSetIdAsync(request.Options, link, cancellationToken);
        }

        link.Update(configurationId.Value, newOptionSetId);

        // Clean up the previous option set if it was replaced and is no longer referenced elsewhere
        if (oldOptionSet != null && oldOptionSet.Id != newOptionSetId)
        {
            var oldSetIsShared = await optionSetRepository
                .IsUsedByOtherAsync(oldOptionSet.Id, link.Id, cancellationToken);

            if (!oldSetIsShared)
            {
                optionSetRepository.Delete(oldOptionSet);
            }
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
    }

    private async Task<Guid?> ResolveOptionSetIdAsync(List<QuestionOptionCommand>? options, QuestionSheet link, CancellationToken cancellationToken)
    {
        if (options == null || options.Count == 0)
        {
            return null;
        }

        var requested = options
            .Select(o => (Text: o.OptionText.Trim(), o.TagIds))
            .ToList();

        // Fetch all matching options in a single query to avoid N+1 database calls
        var existingOptions = await optionRepository
            .GetByTextsWithTagsAsync(requested.Select(o => o.Text)
            .Distinct()
            .ToList(), cancellationToken);

        var optionsByText = existingOptions
            .ToDictionary(o => o.OptionText, StringComparer.OrdinalIgnoreCase);

        var optionIds = new List<Guid>(requested.Count);

        // Reuse existing options or create new ones, and synchronize their global tags
        foreach (var item in requested)
        {
            if (!optionsByText.TryGetValue(item.Text, out var option))
            {
                option = new Option(item.Text);

                optionRepository.Add(option);
                optionsByText.Add(item.Text, option);
            }

            option.SyncTags(item.TagIds);

            optionIds.Add(option.Id);
        }

        // Compute content hash to check if an identical option set already exists
        var hash = hashService
            .ComputeHash(optionIds);

        var existingSetId = await optionSetRepository
            .GetIdByHashAsync(hash, cancellationToken);

        if (existingSetId.HasValue)
        {
            return existingSetId;
        }

        // Update the current option set in-place if it is not shared with other questions
        if (link.OptionSet != null)
        {
            var oldSetIsShared = await optionSetRepository
                .IsUsedByOtherAsync(link.OptionSet.Id, link.Id, cancellationToken);

            if (!oldSetIsShared)
            {
                link.OptionSet.Update(hash, optionIds);
                return link.OptionSet.Id;
            }
        }

        // Create a new option set if no match exists and the previous set is shared
        var newSet = OptionSet.Create(hash, optionIds);

        optionSetRepository.Add(newSet);

        return newSet.Id;
    }
}
