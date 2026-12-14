using FluentValidation;

namespace CRM.AlMohtaref.Application.Features.Auth.RefreshToken
{
    public class RefreshTokenCommandValidator : AbstractValidator<RefreshTokenCommand>
    {
        public RefreshTokenCommandValidator()
        {
            RuleFor(x => x.RefreshToken)
                .Cascade(CascadeMode.Stop)
                .NotEmpty().WithMessage("Refresh token format is invalid.")
                .MaximumLength(500).WithMessage("Refresh token format is invalid.")
                .Must(BeValidTokenFormat).WithMessage("Refresh token format is invalid.");
        }

        private bool BeValidTokenFormat(string? refreshToken)
        {
            if (string.IsNullOrWhiteSpace(refreshToken))
                return false;

            var parts = refreshToken.Split('.');
            return parts.Length == 2
                && Guid.TryParse(parts[0], out _)
                && !string.IsNullOrWhiteSpace(parts[1]);
        }
    }
}
