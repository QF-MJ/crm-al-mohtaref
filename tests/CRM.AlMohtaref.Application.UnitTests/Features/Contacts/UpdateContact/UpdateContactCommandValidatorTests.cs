using CRM.AlMohtaref.Application.Features.Contacts.UpdateContact;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Contacts.UpdateContact;

public class UpdateContactCommandValidatorTests
{
    private readonly UpdateContactCommandValidator _validator = new();

    private static UpdateContactCommand Make(
        Guid? id = null,
        string fullName = "أحمد محمد",
        string phoneNumber = "0999123456",
        List<Guid>? tagIds = null) =>
        new(id ?? Guid.NewGuid(), fullName, phoneNumber, tagIds);

    [Fact]
    public void ValidCommand_IsValid() =>
        Assert.True(_validator.Validate(Make()).IsValid);

    [Fact]
    public void EmptyId_IsInvalid() =>
        Assert.True(_validator.Validate(Make(id: Guid.Empty)).HasErrorFor("Id"));

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void EmptyOrWhitespaceFullName_IsInvalid(string name) =>
        Assert.True(_validator.Validate(Make(fullName: name)).HasErrorFor("FullName"));

    [Fact]
    public void FullNameLongerThan200_IsInvalid() =>
        Assert.True(_validator.Validate(Make(fullName: new string('أ', 201))).HasErrorFor("FullName"));

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("abc")]
    [InlineData("09-99; DROP TABLE")]
    [InlineData("123")]
    public void InvalidPhoneNumber_IsInvalid(string phone) =>
        Assert.True(_validator.Validate(Make(phoneNumber: phone)).HasErrorFor("PhoneNumber"));

    [Fact]
    public void PhoneNumberLongerThan20_IsInvalid() =>
        Assert.True(_validator.Validate(Make(phoneNumber: new string('1', 21))).HasErrorFor("PhoneNumber"));

    [Theory]
    [InlineData("0999123456")]
    [InlineData("+963999123456")]
    public void ValidPhoneNumber_IsValid(string phone) =>
        Assert.True(_validator.Validate(Make(phoneNumber: phone)).IsValid);

    [Fact]
    public void NullTagIds_AreValid() =>
        Assert.True(_validator.Validate(Make(tagIds: null)).IsValid);

    [Fact]
    public void EmptyTagIds_AreValid() =>
        Assert.True(_validator.Validate(Make(tagIds: new List<Guid>())).IsValid);

    [Fact]
    public void DuplicateTagIds_AreInvalid()
    {
        var id = Guid.NewGuid();

        Assert.True(_validator.Validate(Make(tagIds: new List<Guid> { id, id })).HasErrorFor("TagIds"));
    }

    [Fact]
    public void EmptyGuidInTagIds_IsInvalid() =>
        Assert.True(_validator.Validate(Make(tagIds: new List<Guid> { Guid.Empty })).HasErrorFor("TagIds"));

    [Fact]
    public void MoreThan50TagIds_AreInvalid()
    {
        var tags = Enumerable.Range(0, 51).Select(_ => Guid.NewGuid()).ToList();

        Assert.True(_validator.Validate(Make(tagIds: tags)).HasErrorFor("TagIds"));
    }
}