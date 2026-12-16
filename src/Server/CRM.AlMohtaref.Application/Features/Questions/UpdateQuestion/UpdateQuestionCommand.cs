using CRM.AlMohtaref.Application.Common.Attributes;
using CRM.AlMohtaref.Application.Features.Questions.UpdateQuestion;
using CRM.AlMohtaref.Domain.Entities.Questions;
using CRM.AlMohtaref.Domain.Entities.Users;
using MediatR;

namespace CRM.AlMohtaref.Application.Features.Questions;


[AuthorizePermissions(Role = Role.Manager, Department = "التسويق")]
[AuthorizePermissions(Role = Role.Manager, Department = "الإدارة")]

public record UpdateQuestionCommand(
    Guid SheetId,
    Guid QuestionId,
    QuestionType Type,
    QuestionTarget? Target,
    Guid? FieldId,
    List<QuestionOptionCommand>? Options
) : IRequest;