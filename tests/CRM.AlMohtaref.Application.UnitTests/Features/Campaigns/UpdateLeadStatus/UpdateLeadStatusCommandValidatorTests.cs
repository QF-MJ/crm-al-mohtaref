using CRM.AlMohtaref.Application.Features.Campaigns.UpdateLeadStatus;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using FluentValidation.TestHelper;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Campaigns.UpdateLeadStatus;

public class UpdateLeadStatusCommandValidatorTests
{
    private const string IdRequiredMessage = "معرف العميل المحتمل مطلوب";
    private const string StatusInvalidMessage = "حالة العميل المحتمل غير صالحة";

    private readonly UpdateLeadStatusCommandValidator _validator = new();

    public static IEnumerable<object[]> AllLeadStatuses() =>
        Enum.GetValues<LeadStatus>().Select(s => new object[] { s });

    // ───────────── Happy path ─────────────

    [Fact]
    public void ValidCommand_HasNoErrors()
    {
        _validator.TestValidate(new UpdateLeadStatusCommand(Guid.NewGuid(), LeadStatus.Contacting))
            .ShouldNotHaveAnyValidationErrors();
    }

    [Theory]
    [MemberData(nameof(AllLeadStatuses))]
    public void EveryDefinedLeadStatus_Passes(LeadStatus status)
    {
        _validator.TestValidate(new UpdateLeadStatusCommand(Guid.NewGuid(), status))
            .ShouldNotHaveValidationErrorFor(x => x.Status);
    }

    [Fact]
    public void AnyNonEmptyGuid_Passes()
    {
        var id = new Guid("00000000-0000-0000-0000-000000000001");

        _validator.TestValidate(new UpdateLeadStatusCommand(id, LeadStatus.New))
            .ShouldNotHaveValidationErrorFor(x => x.Id);
    }

    // ───────────── Id ─────────────

    [Fact]
    public void Id_Empty_Fails_WithMessage()
    {
        _validator.TestValidate(new UpdateLeadStatusCommand(Guid.Empty, LeadStatus.New))
            .ShouldHaveValidationErrorFor(x => x.Id)
            .WithErrorMessage(IdRequiredMessage);
    }

    [Fact]
    public void Id_Default_Fails()
    {
        _validator.TestValidate(new UpdateLeadStatusCommand(default, LeadStatus.New))
            .ShouldHaveValidationErrorFor(x => x.Id);
    }

    [Fact]
    public void Id_Empty_ReportsOnlyOneError()
    {
        var result = _validator.TestValidate(new UpdateLeadStatusCommand(Guid.Empty, LeadStatus.New));

        Assert.Single(result.Errors);
    }

    // ───────────── Status ─────────────

    [Theory]
    [InlineData(0)]    
    [InlineData(-1)]
    [InlineData(19)]   
    [InlineData(999)]
    public void Status_OutOfRange_Fails_WithMessage(int raw)
    {
        _validator.TestValidate(new UpdateLeadStatusCommand(Guid.NewGuid(), (LeadStatus)raw))
            .ShouldHaveValidationErrorFor(x => x.Status)
            .WithErrorMessage(StatusInvalidMessage);
    }

    [Fact]
    public void Status_Default_Fails()
    {
        // default(LeadStatus) == 0 وهي غير معرّفة (New = 1)
        _validator.TestValidate(new UpdateLeadStatusCommand(Guid.NewGuid(), default))
            .ShouldHaveValidationErrorFor(x => x.Status);
    }

    [Fact]
    public void Status_Invalid_ReportsOnlyOneError()
    {
        var result = _validator.TestValidate(new UpdateLeadStatusCommand(Guid.NewGuid(), (LeadStatus)999));

        Assert.Single(result.Errors);
    }

    // ───────────── Combined ─────────────

    [Fact]
    public void BothInvalid_ReportsBothErrors()
    {
        var result = _validator.TestValidate(new UpdateLeadStatusCommand(Guid.Empty, (LeadStatus)999));

        result.ShouldHaveValidationErrorFor(x => x.Id);
        result.ShouldHaveValidationErrorFor(x => x.Status);
        Assert.Equal(2, result.Errors.Count);
    }
}
