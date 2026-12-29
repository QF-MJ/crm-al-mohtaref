using CRM.AlMohtaref.Application.Features.Issues.UpdateIssueStatus;
using CRM.AlMohtaref.Domain.Enums;
using FluentValidation.TestHelper;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Issues.UpdateIssueStatus;

// Validator = configuration rules only (shape of the input).
public class UpdateIssueStatusCommandValidatorTests
{
    private readonly UpdateIssueStatusCommandValidator _validator = new();

    // ---------- Builders ----------

    private static UpdateIssueStatusCommand Valid(IssueStatus status = IssueStatus.Open) =>
        new(Guid.NewGuid(), status);

    public static IEnumerable<object[]> AllStatuses() =>
        Enum.GetValues<IssueStatus>().Select(s => new object[] { s });

    // ---------- Happy path ----------

    [Theory]
    [MemberData(nameof(AllStatuses))]
    public void ValidCommand_ForEveryDefinedStatus_HasNoErrors(IssueStatus status)
    {
        _validator.TestValidate(Valid(status)).ShouldNotHaveAnyValidationErrors();
    }

    // ---------- Id ----------

    [Fact]
    public void Id_Empty_Fails()
    {
        _validator.TestValidate(Valid() with { Id = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.Id)
            .WithErrorMessage("معرّف المشكلة مطلوب");
    }

    [Fact]
    public void Id_NonEmpty_Passes()
    {
        _validator.TestValidate(Valid() with { Id = Guid.NewGuid() })
            .ShouldNotHaveValidationErrorFor(x => x.Id);
    }

    // ---------- Status ----------

    [Theory]
    [InlineData(-1)]
    [InlineData(99)]
    [InlineData(9999)]
    public void Status_Undefined_Fails(int raw)
    {
        _validator.TestValidate(Valid() with { Status = (IssueStatus)raw })
            .ShouldHaveValidationErrorFor(x => x.Status)
            .WithErrorMessage("حالة المشكلة غير صالحة");
    }

    // ---------- Several errors at once ----------

    [Fact]
    public void IdAndStatusInvalid_ReportsBoth()
    {
        var result = _validator.TestValidate(new UpdateIssueStatusCommand(Guid.Empty, (IssueStatus)9999));

        result.ShouldHaveValidationErrorFor(x => x.Id);
        result.ShouldHaveValidationErrorFor(x => x.Status);
    }
}
