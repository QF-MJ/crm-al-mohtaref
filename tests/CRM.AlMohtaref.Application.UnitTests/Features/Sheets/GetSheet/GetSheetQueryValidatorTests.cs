using CRM.AlMohtaref.Application.Features.Sheets.GetSheet;
using FluentValidation.TestHelper;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Sheets.GetSheet;

public class GetSheetQueryValidatorTests
{
    private readonly GetSheetQueryValidator _validator = new();

    [Fact]
    public void ValidId_HasNoErrors()
        => _validator.TestValidate(new GetSheetQuery(Guid.NewGuid()))
            .ShouldNotHaveAnyValidationErrors();

    [Fact]
    public void EmptyId_HasErrorWithMessage()
        => _validator.TestValidate(new GetSheetQuery(Guid.Empty))
            .ShouldHaveValidationErrorFor(x => x.Id)
            .WithErrorMessage("معرف الشيت غير صالح.");
}
