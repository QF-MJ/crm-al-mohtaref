using CRM.AlMohtaref.Application.Features.Contacts;
using CRM.AlMohtaref.Application.Features.Contacts.GetContact;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Contacts.GetContact;

public class GetContactQueryValidatorTests
{
    private readonly GetContactQueryValidator _validator = new();

    private static bool HasErrorOn(FluentValidation.Results.ValidationResult result, string property) =>
        result.Errors.Any(e => e.PropertyName == property || e.PropertyName.StartsWith(property + "["));

    [Fact]
    public void ValidQuery_Passes() =>
        Assert.True(_validator.Validate(
            new GetContactQuery(Guid.NewGuid(), new List<UnifiedProfileSection> { UnifiedProfileSection.ContactMainInfo })).IsValid);

    [Fact]
    public void AllSections_WithoutDuplicates_Passes() =>
        Assert.True(_validator.Validate(
            new GetContactQuery(Guid.NewGuid(), Enum.GetValues<UnifiedProfileSection>().ToList())).IsValid);

    [Fact]
    public void EmptyStudentId_IsInvalid() =>
        Assert.True(HasErrorOn(
            _validator.Validate(new GetContactQuery(Guid.Empty, new List<UnifiedProfileSection> { UnifiedProfileSection.ContactMainInfo })),
            "StudentId"));

    [Fact]
    public void EmptySections_IsInvalid() =>
        Assert.True(HasErrorOn(
            _validator.Validate(new GetContactQuery(Guid.NewGuid(), new List<UnifiedProfileSection>())),
            "Sections"));

    // Expected to fail: the Must rule calls sections.Distinct() on a null list and throws instead of returning a validation error.
    [Fact]
    public void NullSections_IsInvalid_WithoutThrowing()
    {
        var result = _validator.Validate(new GetContactQuery(Guid.NewGuid(), null!));

        Assert.True(HasErrorOn(result, "Sections"));
    }

    [Fact]
    public void DuplicateSections_AreInvalid() =>
        Assert.True(HasErrorOn(
            _validator.Validate(new GetContactQuery(Guid.NewGuid(),
                new List<UnifiedProfileSection> { UnifiedProfileSection.ContactNotes, UnifiedProfileSection.ContactNotes })),
            "Sections"));

    [Fact]
    public void UndefinedEnumValue_IsInvalid() =>
        Assert.True(HasErrorOn(
            _validator.Validate(new GetContactQuery(Guid.NewGuid(),
                new List<UnifiedProfileSection> { (UnifiedProfileSection)999 })),
            "Sections"));

    [Fact]
    public void ValidAndUndefinedMixed_IsInvalid() =>
        Assert.True(HasErrorOn(
            _validator.Validate(new GetContactQuery(Guid.NewGuid(),
                new List<UnifiedProfileSection> { UnifiedProfileSection.ContactTags, (UnifiedProfileSection)(-1) })),
            "Sections"));
}
