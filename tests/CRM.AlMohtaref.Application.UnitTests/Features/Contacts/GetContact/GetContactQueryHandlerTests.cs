using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ContactDetail;
using CRM.AlMohtaref.Application.Features.Contacts.GetContact;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using Moq;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Contacts.GetContact;

public class GetContactQueryHandlerTests
{
    private const string Sales = "المبيعات";
    private const string CustomerService = "خدمة العملاء";
    private const string Academic = "التوجيه الأكاديمي";

    private readonly Mock<IContactRepository> _contactRepo = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();

    private GetContactQueryHandler CreateHandler() => new(_contactRepo.Object, _currentUser.Object);

    private void SetupAdmin(bool isAdmin = true) =>
        _currentUser
            .Setup(u => u.IsAdministrationManager())
            .Returns(isAdmin);

    private void SetupDepartments(params string[] departments) =>
        _currentUser
            .Setup(u => u.IsDepartmentMember(It.IsAny<string>()))
            .Returns<string>(d => departments.Contains(d));

    private static GetContactQuery QueryFor(params UnifiedProfileSection[] sections) =>
        new(Guid.NewGuid(), sections.ToList());

    private void SetupRepositoryReturns(ContactDetailDto? dto) =>
        _contactRepo
            .Setup(r => r.GetDetailAsync(It.IsAny<GetContactQuery>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(dto);

    [Theory]
    [InlineData(UnifiedProfileSection.ContactMainInfo)]
    [InlineData(UnifiedProfileSection.ContactNotes)]
    [InlineData(UnifiedProfileSection.ContactTags)]
    [InlineData(UnifiedProfileSection.ContactStudents)]
    [InlineData(UnifiedProfileSection.StudentTags)]
    [InlineData(UnifiedProfileSection.StudentCampaignLeads)]
    [InlineData(UnifiedProfileSection.StudentEnrollments)]
    [InlineData(UnifiedProfileSection.StudentPayments)]
    public async Task Admin_CanViewEverySection(UnifiedProfileSection section)
    {
        SetupAdmin();
        var expected = new ContactDetailDto();
        SetupRepositoryReturns(expected);

        var result = await CreateHandler().Handle(QueryFor(section), CancellationToken.None);

        Assert.Same(expected, result);
    }

    [Theory]
    [InlineData(UnifiedProfileSection.ContactMainInfo)]
    [InlineData(UnifiedProfileSection.ContactStudents)]
    public async Task UserWithoutAnyDepartment_CanViewMainInfoAndStudents(UnifiedProfileSection section)
    {
        SetupDepartments();
        var expected = new ContactDetailDto();
        SetupRepositoryReturns(expected);

        var result = await CreateHandler().Handle(QueryFor(section), CancellationToken.None);

        Assert.Same(expected, result);
    }

    [Theory]
    [InlineData(Sales, UnifiedProfileSection.ContactNotes)]
    [InlineData(CustomerService, UnifiedProfileSection.ContactNotes)]
    [InlineData(Academic, UnifiedProfileSection.ContactNotes)]
    [InlineData(Sales, UnifiedProfileSection.ContactTags)]
    [InlineData(Academic, UnifiedProfileSection.ContactTags)]
    [InlineData(Sales, UnifiedProfileSection.StudentTags)]
    [InlineData(Academic, UnifiedProfileSection.StudentTags)]
    [InlineData(Sales, UnifiedProfileSection.StudentCampaignLeads)]
    [InlineData(Sales, UnifiedProfileSection.StudentPayments)]
    [InlineData(Sales, UnifiedProfileSection.StudentEnrollments)]
    [InlineData(CustomerService, UnifiedProfileSection.StudentEnrollments)]
    [InlineData(Academic, UnifiedProfileSection.StudentEnrollments)]
    public async Task DepartmentWithAccess_CanViewSection(string department, UnifiedProfileSection section)
    {
        SetupDepartments(department);
        var expected = new ContactDetailDto();
        SetupRepositoryReturns(expected);

        var result = await CreateHandler().Handle(QueryFor(section), CancellationToken.None);

        Assert.Same(expected, result);
    }

    [Theory]
    [InlineData(CustomerService, UnifiedProfileSection.ContactTags)]
    [InlineData(CustomerService, UnifiedProfileSection.StudentTags)]
    [InlineData(CustomerService, UnifiedProfileSection.StudentCampaignLeads)]
    [InlineData(CustomerService, UnifiedProfileSection.StudentPayments)]
    [InlineData(Academic, UnifiedProfileSection.StudentCampaignLeads)]
    [InlineData(Academic, UnifiedProfileSection.StudentPayments)]
    public async Task DepartmentWithoutAccess_ThrowsForbidden_AndDoesNotQueryRepository(string department, UnifiedProfileSection section)
    {
        SetupDepartments(department);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateHandler().Handle(QueryFor(section), CancellationToken.None));

        _contactRepo.Verify(r => r.GetDetailAsync(It.IsAny<GetContactQuery>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(UnifiedProfileSection.ContactNotes)]
    [InlineData(UnifiedProfileSection.ContactTags)]
    [InlineData(UnifiedProfileSection.StudentTags)]
    [InlineData(UnifiedProfileSection.StudentCampaignLeads)]
    [InlineData(UnifiedProfileSection.StudentEnrollments)]
    [InlineData(UnifiedProfileSection.StudentPayments)]
    public async Task UserWithoutAnyDepartment_IsForbiddenFromRestrictedSections(UnifiedProfileSection section)
    {
        SetupDepartments();

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateHandler().Handle(QueryFor(section), CancellationToken.None));
    }

    [Fact]
    public async Task OneForbiddenSectionAmongAllowedOnes_ThrowsForbidden()
    {
        SetupDepartments(Academic);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateHandler().Handle(
                QueryFor(UnifiedProfileSection.ContactMainInfo, UnifiedProfileSection.ContactNotes, UnifiedProfileSection.StudentPayments),
                CancellationToken.None));

        _contactRepo.Verify(r => r.GetDetailAsync(It.IsAny<GetContactQuery>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task AllSectionsAllowed_ForSales_ReturnsDetail()
    {
        SetupDepartments(Sales);
        var expected = new ContactDetailDto();
        SetupRepositoryReturns(expected);

        var result = await CreateHandler().Handle(
            QueryFor(Enum.GetValues<UnifiedProfileSection>()), CancellationToken.None);

        Assert.Same(expected, result);
    }

    [Fact]
    public async Task UndefinedSection_ForNonAdmin_ThrowsForbidden()
    {
        SetupDepartments(Sales);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateHandler().Handle(QueryFor((UnifiedProfileSection)999), CancellationToken.None));
    }

    [Fact]
    public async Task ContactNotFound_ThrowsNotFound()
    {
        SetupAdmin();
        SetupRepositoryReturns(null);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            CreateHandler().Handle(QueryFor(UnifiedProfileSection.ContactMainInfo), CancellationToken.None));
    }

    [Fact]
    public async Task NotFoundMessage_ContainsStudentId()
    {
        SetupAdmin();
        SetupRepositoryReturns(null);
        var query = QueryFor(UnifiedProfileSection.ContactMainInfo);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() =>
            CreateHandler().Handle(query, CancellationToken.None));

        Assert.Contains(query.StudentId.ToString(), ex.Message);
    }

    [Fact]
    public async Task Handle_PassesSameQueryAndCancellationToken_ToRepository()
    {
        using var cts = new CancellationTokenSource();
        SetupAdmin();
        var query = QueryFor(UnifiedProfileSection.ContactMainInfo);
        _contactRepo
            .Setup(r => r.GetDetailAsync(query, cts.Token))
            .ReturnsAsync(new ContactDetailDto());

        await CreateHandler().Handle(query, cts.Token);

        _contactRepo.Verify(r => r.GetDetailAsync(query, cts.Token), Times.Once);
    }

    [Fact]
    public async Task AdminOnly_ShortCircuitsBeforeCheckingOtherDepartments()
    {
        SetupAdmin();
        SetupRepositoryReturns(new ContactDetailDto());

        await CreateHandler().Handle(QueryFor(UnifiedProfileSection.StudentPayments), CancellationToken.None);

        _currentUser.Verify(u => u.IsDepartmentMember(It.IsAny<string>()), Times.Never);
    }
}
