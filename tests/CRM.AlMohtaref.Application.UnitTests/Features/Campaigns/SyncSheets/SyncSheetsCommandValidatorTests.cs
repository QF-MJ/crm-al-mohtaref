using CRM.AlMohtaref.Application.Features.Campaigns.SyncSheets;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Campaigns.SyncSheets;

public class SyncSheetsCommandValidatorTests
{
    private readonly SyncSheetsCommandValidator _validator = new();

    [Fact]
    public void ValidCommand_Passes() =>
        Assert.True(_validator.Validate(new SyncSheetsCommand(Guid.NewGuid())).IsValid);

    [Fact]
    public void EmptyCampaignId_IsInvalid()
    {
        var result = _validator.Validate(new SyncSheetsCommand(Guid.Empty));

        Assert.False(result.IsValid);
        Assert.Single(result.Errors, e => e.PropertyName == "CampaignId");
    }
}
