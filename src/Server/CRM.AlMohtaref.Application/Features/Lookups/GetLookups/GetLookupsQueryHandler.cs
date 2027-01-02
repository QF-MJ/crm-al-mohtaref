using CRM.AlMohtaref.Application.Common.Extensions;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Domain.Enums;
using MediatR;
using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;

namespace CRM.AlMohtaref.Application.Features.Lookups.GetLookups;

public class GetLookupsQueryHandler(ILookupRepository lookup)
    : IRequestHandler<GetLookupsQuery, LookupsDto>
{
    public async Task<LookupsDto> Handle(GetLookupsQuery request, CancellationToken cancellationToken)
    {
        LookupsDto lookupsDto = await lookup.GetAllLookupsAsync(cancellationToken);

        lookupsDto.CampaignStatuses = EnumLookupExtensions.ToEnumItems<CampaignStatus>();
        lookupsDto.ContactStatuses = EnumLookupExtensions.ToEnumItems<ContactStatus>();
        lookupsDto.IssueEscalationLevels = EnumLookupExtensions.ToEnumItems<IssueEscalationLevel>();
        lookupsDto.IssueStatuses = EnumLookupExtensions.ToEnumItems<IssueStatus>();
        lookupsDto.IssueTypes = EnumLookupExtensions.ToEnumItems<IssueType>();
        lookupsDto.LeadStatuses = EnumLookupExtensions.ToEnumItems<LeadStatus>();
        lookupsDto.NoteSources = EnumLookupExtensions.ToEnumItems<NoteSource>();
        lookupsDto.PaymentStatuses = EnumLookupExtensions.ToEnumItems<PaymentStatus>();
        lookupsDto.QuestionTargets = EnumLookupExtensions.ToEnumItems<QuestionTarget>();
        lookupsDto.QuestionTypes = EnumLookupExtensions.ToEnumItems<QuestionType>();
        lookupsDto.Roles = EnumLookupExtensions.ToEnumItems<Role>();
        lookupsDto.TaskStatuses = EnumLookupExtensions.ToEnumItems<TaskStatus>();
        lookupsDto.TaskTypes = EnumLookupExtensions.ToEnumItems<TaskType>();

        return lookupsDto;
    }
}
