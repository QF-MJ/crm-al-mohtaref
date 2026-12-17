using CRM.AlMohtaref.Application.Features.Campaigns;
using CRM.AlMohtaref.Application.Features.Campaigns.UpdateCampaignStatus;
using CRM.AlMohtaref.Domain.Enums;
using FluentValidation.TestHelper;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Campaigns.UpdateCampaignStatus;


public class UpdateCampaignStatusCommandValidatorTests
{
    private const string IdRequiredMessage = "معرف الحملة مطلوب";
    private const string StatusInvalidMessage = "حالة الحملة غير صالحة";

    private readonly UpdateCampaignStatusCommandValidator _validator = new();

    public static IEnumerable<object[]> AllStatuses() =>
        Enum.GetValues<CampaignStatus>().Select(s => new object[] { s });

    [Fact]
    public void ValidCommand_HasNoErrors()
    {
        _validator.TestValidate(new UpdateCampaignStatusCommand(Guid.NewGuid(), CampaignStatus.Approved))
            .ShouldNotHaveAnyValidationErrors();
    }

    [Theory]
    [MemberData(nameof(AllStatuses))]
    public void EveryDefinedStatus_Passes(CampaignStatus status)
    {
        _validator.TestValidate(new UpdateCampaignStatusCommand(Guid.NewGuid(), status))
            .ShouldNotHaveValidationErrorFor(x => x.Status);
    }

    [Fact]
    public void Id_Empty_Fails_WithMessage()
    {
        _validator.TestValidate(new UpdateCampaignStatusCommand(Guid.Empty, CampaignStatus.New))
            .ShouldHaveValidationErrorFor(x => x.Id)
            .WithErrorMessage(IdRequiredMessage);
    }

    [Fact]
    public void Id_Empty_ReportsOnlyOneError()
    {
        var result = _validator.TestValidate(new UpdateCampaignStatusCommand(Guid.Empty, CampaignStatus.New));

        Assert.Single(result.Errors);
    }

    [Theory]
    [InlineData(0)]    
    [InlineData(-1)]
    [InlineData(8)]   
    [InlineData(999)]
    public void Status_OutOfRange_Fails_WithMessage(int raw)
    {
        _validator.TestValidate(new UpdateCampaignStatusCommand(Guid.NewGuid(), (CampaignStatus)raw))
            .ShouldHaveValidationErrorFor(x => x.Status)
            .WithErrorMessage(StatusInvalidMessage);
    }

    [Fact]
    public void Status_Default_Fails()
    {
        _validator.TestValidate(new UpdateCampaignStatusCommand(Guid.NewGuid(), default))
            .ShouldHaveValidationErrorFor(x => x.Status);
    }

    [Fact]
    public void BothInvalid_ReportsBothErrors()
    {
        var result = _validator.TestValidate(new UpdateCampaignStatusCommand(Guid.Empty, (CampaignStatus)999));

        result.ShouldHaveValidationErrorFor(x => x.Id);
        result.ShouldHaveValidationErrorFor(x => x.Status);
        Assert.Equal(2, result.Errors.Count);
    }

 
}
