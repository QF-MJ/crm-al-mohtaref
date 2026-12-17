using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Auth.Login;
using CRM.AlMohtaref.Application.Features.Auth.Logout;
using CRM.AlMohtaref.Application.Features.Auth.RefreshToken;
using CRM.AlMohtaref.Application.Features.Campaigns.UpdateCampaign;
using CRM.AlMohtaref.Application.Features.Contacts.GetContacts;
using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Application.Features.Lookups.GetLookups;
using CRM.AlMohtaref.Application.Features.Questions.UpdateQuestion;
using CRM.AlMohtaref.Application.Features.Users.CreateUser;
using CRM.AlMohtaref.Application.Features.Users.GetUser;
using CRM.AlMohtaref.Application.Features.Users.GetUsers;
using CRM.AlMohtaref.Application.Features.Users.UpdateUser;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using FluentValidation;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Moq;
using Xunit;

namespace CRM.AlMohtaref.Application.UnitTests;

public class DependencyInjectionTests : IDisposable
{
    private readonly Mock<ILookupRepository> _lookup = new();
    private readonly ServiceProvider _provider;

    public DependencyInjectionTests()
    {
        var services = new ServiceCollection();
        services.AddApplication();
        services.AddSingleton<ICurrentUserService>(Mock.Of<ICurrentUserService>());
        services.AddSingleton(_lookup.Object);
        _provider = services.BuildServiceProvider();
    }

    public void Dispose() => _provider.Dispose();

    [Theory]
    [InlineData(typeof(GetContactsQuery))]
    [InlineData(typeof(GetUsersQuery))]
    [InlineData(typeof(GetUserQuery))]
    [InlineData(typeof(GetLookupsQuery))]
    [InlineData(typeof(CreateUserCommand))]
    [InlineData(typeof(UpdateUserCommand))]
    [InlineData(typeof(LoginCommand))]
    [InlineData(typeof(LogoutCommand))]
    [InlineData(typeof(RefreshTokenCommand))]
    [InlineData(typeof(UpdateCampaignCommand))]
    [InlineData(typeof(UpdateQuestionCommand))]
    public void ValidatorIsRegistered_ForEveryRequest(Type requestType)
    {
        var validatorType = typeof(IValidator<>).MakeGenericType(requestType);

        Assert.NotNull(_provider.GetService(validatorType));
    }

    [Fact]
    public async Task Pipeline_RejectsInvalidRequest_WithValidationException()
    {
        var mediator = _provider.GetRequiredService<IMediator>();

        await Assert.ThrowsAsync<FluentValidation.ValidationException>(
            () => mediator.Send(new GetLookupsQuery(new List<LookupType>())));
    }

    [Fact]
    public async Task Pipeline_RejectsUndefinedEnum_WithValidationException()
    {
        var mediator = _provider.GetRequiredService<IMediator>();

        await Assert.ThrowsAsync<FluentValidation.ValidationException>(
            () => mediator.Send(new GetLookupsQuery(new List<LookupType> { (LookupType)99 })));
    }

    [Fact]
    public async Task Pipeline_ExecutesHandler_ForValidRequest()
    {
        _lookup.Setup(l => l.GetTagsAsync(It.IsAny<CancellationToken>()))
               .ReturnsAsync(new[] { new LookupItemDto(Guid.NewGuid(), "VIP") });
        var mediator = _provider.GetRequiredService<IMediator>();

        var result = await mediator.Send(new GetLookupsQuery(new List<LookupType> { LookupType.Tags }));

        Assert.Single(result.Tags!);
    }


    [Fact]
    public async Task Pipeline_UnauthenticatedCallToSecuredRequest_ThrowsUnauthorizedException()
    {
        var mediator = _provider.GetRequiredService<IMediator>();

        await Assert.ThrowsAsync<UnauthorizedException>(() => mediator.Send(new GetContactsQuery()));
    }
}
