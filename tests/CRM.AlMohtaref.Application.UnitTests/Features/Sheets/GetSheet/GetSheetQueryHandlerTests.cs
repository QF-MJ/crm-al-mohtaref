using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Sheets.Dtos;
using CRM.AlMohtaref.Application.Features.Sheets.GetSheet;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using Moq;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Sheets.GetSheet;

public class GetSheetQueryHandlerTests
{
    private readonly Mock<ISheetRepository> _sheets = new();

    private GetSheetQueryHandler CreateHandler() => new(_sheets.Object);

    [Fact]
    public async Task ExistingSheet_ReturnsRepositoryResult()
    {
        var expected = new SheetDetailsDto(Guid.NewGuid(), "Sheet 1", []);
        _sheets.Setup(r => r.GetDetailAsync(expected.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(expected);

        var result = await CreateHandler().Handle(new GetSheetQuery(expected.Id), CancellationToken.None);

        Assert.Same(expected, result);
    }

    [Fact]
    public async Task MissingSheet_ThrowsNotFound()
    {
        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => CreateHandler().Handle(new GetSheetQuery(Guid.NewGuid()), CancellationToken.None));

        Assert.Equal("الشيت غير موجود", exception.Message);
    }

    [Fact]
    public async Task PassesIdAndCancellationTokenToRepository()
    {
        var id = Guid.NewGuid();
        using var cts = new CancellationTokenSource();
        _sheets.Setup(r => r.GetDetailAsync(id, cts.Token))
            .ReturnsAsync(new SheetDetailsDto(id, "Sheet 1", []));

        await CreateHandler().Handle(new GetSheetQuery(id), cts.Token);

        _sheets.Verify(r => r.GetDetailAsync(id, cts.Token), Times.Once());
    }
}
