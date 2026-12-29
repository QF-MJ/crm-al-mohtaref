using CRM.AlMohtaref.Application.Features.Issues.GetIssue;
using FluentValidation.TestHelper;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.GetIssue;

public class GetIssueQueryValidatorTests
{
    private readonly GetIssueQueryValidator _validator = new();

    [Fact]
    public void ValidQuery_HasNoErrors()
    {
        _validator.TestValidate(new GetIssueQuery(Guid.NewGuid())).ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void Id_Empty_Fails()
    {
        _validator.TestValidate(new GetIssueQuery(Guid.Empty))
            .ShouldHaveValidationErrorFor(x => x.Id)
            .WithErrorMessage("معرّف المشكلة مطلوب");
    }

    [Fact]
    public void Id_Default_Fails()
    {
        _validator.TestValidate(new GetIssueQuery(default))
            .ShouldHaveValidationErrorFor(x => x.Id);
    }

    [Fact]
    public void Id_Empty_ReportsOnlyOneError()
    {
        var result = _validator.TestValidate(new GetIssueQuery(Guid.Empty));

        Assert.Single(result.Errors);
    }

    [Fact]
    public void AnyNonEmptyGuid_Passes()
    {
        var id = new Guid("00000000-0000-0000-0000-000000000001");

        _validator.TestValidate(new GetIssueQuery(id)).ShouldNotHaveValidationErrorFor(x => x.Id);
    }
}
