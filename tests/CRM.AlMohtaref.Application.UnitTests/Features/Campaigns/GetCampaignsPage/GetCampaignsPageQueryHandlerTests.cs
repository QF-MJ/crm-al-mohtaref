using CRM.AlMohtaref.Application.Common.Dtos;
using CRM.AlMohtaref.Application.Features.Campaigns.Dtos;
using CRM.AlMohtaref.Application.Features.Campaigns.GetCampaignsPage;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using Moq;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Campaigns.GetCampaignsPage;

public class GetCampaignsPageQueryHandlerTests
{
    private readonly Mock<ICampaignRepository> _repo = new();
    private readonly GetCampaignsPageQueryHandler _handler;

    public GetCampaignsPageQueryHandlerTests()
    {
        _handler = new GetCampaignsPageQueryHandler(_repo.Object);
    }

    private static CampaignListItemDto Item(string title) =>
        new(Guid.NewGuid(), title, 100m, "مسار", "نشطة");

    [Fact]
    public async Task ReturnsWhatTheRepositoryReturns()
    {
        var query = new GetCampaignsPageQuery();
        var expectedPage = new CampaignsPageDto
        {
            Items = new List<CampaignListItemDto> { Item("أ"), Item("ب") },
            Page = new PageDto(1, false)
        };

        _repo.Setup(r => r.SearchAsync(query, CancellationToken.None)).ReturnsAsync(expectedPage);

        var result = await _handler.Handle(query, CancellationToken.None);

        Assert.Same(expectedPage, result);
        Assert.Equal(2, result.Items.Count);
    }


    [Fact]
    public async Task PassesTheSameQueryToRepository_Once()
    {
        var query = new GetCampaignsPageQuery(
            PageNumber: 3, Title: "حملة", Budget: 500m, TrackName: "مسار", CampaignStatus: Domain.Enums.CampaignStatus.Cancelled);
        _repo.Setup(r => r.SearchAsync(It.IsAny<GetCampaignsPageQuery>(), CancellationToken.None))
            .ReturnsAsync(new CampaignsPageDto());

        await _handler.Handle(query, CancellationToken.None);

        _repo.Verify(r => r.SearchAsync(query, CancellationToken.None), Times.Once);
        _repo.VerifyNoOtherCalls();
    }


    [Fact]
    public async Task RepositoryException_IsPropagated()
    {
        var query = new GetCampaignsPageQuery();
        _repo.Setup(r => r.SearchAsync(query, CancellationToken.None)).ThrowsAsync(new InvalidOperationException("db"));

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => _handler.Handle(query, CancellationToken.None));
    }

    [Fact]
    public void DefaultQuery_StartsAtPageOne_WithNoFilters()
    {
        var query = new GetCampaignsPageQuery();

        Assert.Equal(1, query.PageNumber);
        Assert.Null(query.Title);
        Assert.Null(query.Budget);
        Assert.Null(query.TrackName);
        Assert.Null(query.CampaignStatus);
    }
}
