using CRM.AlMohtaref.Application.Features.Tasks.GetTask;
using FluentValidation.TestHelper;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Tasks.GetTask;

public class GetTaskQueryValidatorTests
{
    private readonly GetTaskQueryValidator _validator = new();

    [Fact]
    public void ValidQuery_HasNoErrors()
    {
        _validator.TestValidate(new GetTaskQuery(Guid.NewGuid()))
            .ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void AnyNonEmptyGuid_Passes()
    {
        var id = new Guid("00000000-0000-0000-0000-000000000001");

        _validator.TestValidate(new GetTaskQuery(id))
            .ShouldNotHaveValidationErrorFor(x => x.TaskId);
    }

    [Fact]
    public void TaskId_Empty_Fails()
    {
        _validator.TestValidate(new GetTaskQuery(Guid.Empty))
            .ShouldHaveValidationErrorFor(x => x.TaskId)
            .WithErrorMessage("\u0645\u0639\u0631\u0641 \u0627\u0644\u0645\u0647\u0645\u0629 \u0645\u0637\u0644\u0648\u0628");
    }

    [Fact]
    public void TaskId_Default_Fails()
    {
        _validator.TestValidate(new GetTaskQuery(default))
            .ShouldHaveValidationErrorFor(x => x.TaskId);
    }

    [Fact]
    public void TaskId_Empty_ReportsOnlyOneError()
    {
        var result = _validator.TestValidate(new GetTaskQuery(Guid.Empty));

        Assert.Single(result.Errors);
    }
}