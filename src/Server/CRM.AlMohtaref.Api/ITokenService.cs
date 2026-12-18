using CRM.AlMohtaref.Domain.Entities.Users;

namespace CRM.AlMohtaref.Api
{
    public interface ITokenService
    {
        Task<string> GenerateAccessToken(User user);

        string GenerateRefreshToken();

        DateTime GetExpireAt();
    }
}
