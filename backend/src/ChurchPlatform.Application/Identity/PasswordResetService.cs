using System.Security.Cryptography;
using System.Text;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Identity;

namespace ChurchPlatform.Application.Identity;

public interface IPasswordResetService
{
    Task<Result<ForgotPasswordResponse>> RequestResetAsync(
        ForgotPasswordRequest request,
        string? requestedFromIp,
        CancellationToken cancellationToken = default);

    Task<Result<ResetPasswordResponse>> ResetPasswordAsync(
        ResetPasswordRequest request,
        CancellationToken cancellationToken = default);
}

public sealed class PasswordResetService(
    IUserRepository userRepository,
    IPasswordResetTokenRepository passwordResetTokenRepository,
    IPasswordHasher passwordHasher,
    IEmailSender emailSender,
    IPasswordResetLinkBuilder resetLinkBuilder,
    IDateTimeProvider dateTimeProvider,
    IUnitOfWork unitOfWork) : IPasswordResetService
{
    private const int TokenByteLength = 32;
    private const int MinPasswordLength = 8;

    private const string GenericRequestMessage =
        "Si el correo está registrado en el portal, recibirás un enlace para restablecer tu contraseña.";

    private const string InvalidTokenMessage =
        "El enlace de recuperación no es válido o ha expirado. Solicita uno nuevo.";

    public async Task<Result<ForgotPasswordResponse>> RequestResetAsync(
        ForgotPasswordRequest request,
        string? requestedFromIp,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.Email))
        {
            return Error.Validation("Auth.InvalidEmail", "El correo electrónico es obligatorio.");
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await userRepository.GetByEmailWithRolesAsync(normalizedEmail, cancellationToken);

        if (user is null || !user.IsActive)
        {
            return new ForgotPasswordResponse(GenericRequestMessage);
        }

        var now = dateTimeProvider.UtcNow;
        var activeTokens = await passwordResetTokenRepository.ListActiveByUserIdAsync(user.Id, now, cancellationToken);
        foreach (var existingToken in activeTokens)
        {
            existingToken.Revoke(now);
        }

        var rawToken = GenerateSecureToken();
        var tokenHash = ComputeTokenHash(rawToken);
        var expiresAtUtc = now.AddMinutes(resetLinkBuilder.TokenExpirationMinutes);

        var resetToken = PasswordResetToken.Create(
            user.Id,
            tokenHash,
            expiresAtUtc,
            now,
            requestedFromIp);

        await passwordResetTokenRepository.AddAsync(resetToken, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var resetUrl = resetLinkBuilder.BuildResetUrl(rawToken);
        var emailMessage = new PasswordResetEmailMessage(
            user.Email,
            user.FullName,
            resetUrl,
            resetLinkBuilder.TokenExpirationMinutes);

        await emailSender.SendPasswordResetEmailAsync(emailMessage, cancellationToken);

        return new ForgotPasswordResponse(GenericRequestMessage);
    }

    public async Task<Result<ResetPasswordResponse>> ResetPasswordAsync(
        ResetPasswordRequest request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.Token))
        {
            return Error.Validation("Auth.InvalidResetToken", InvalidTokenMessage);
        }

        var passwordValidationError = ValidateNewPassword(request.NewPassword);
        if (passwordValidationError is not null)
        {
            return passwordValidationError;
        }

        var now = dateTimeProvider.UtcNow;
        var tokenHash = ComputeTokenHash(request.Token.Trim());
        var resetToken = await passwordResetTokenRepository.GetByTokenHashWithUserAsync(tokenHash, cancellationToken);

        if (resetToken is null || !resetToken.IsValidAt(now) || !resetToken.User.IsActive)
        {
            return Error.Validation("Auth.InvalidResetToken", InvalidTokenMessage);
        }

        var newPasswordHash = passwordHasher.Hash(request.NewPassword);
        resetToken.User.UpdatePasswordHash(newPasswordHash);
        resetToken.MarkAsUsed(now);

        var otherActiveTokens = await passwordResetTokenRepository.ListActiveByUserIdAsync(
            resetToken.UserId,
            now,
            cancellationToken);

        foreach (var otherToken in otherActiveTokens)
        {
            if (otherToken.Id != resetToken.Id)
            {
                otherToken.Revoke(now);
            }
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return new ResetPasswordResponse("Tu contraseña ha sido actualizada correctamente. Ya puedes iniciar sesión.");
    }

    internal static Error? ValidateNewPassword(string? password)
    {
        if (string.IsNullOrWhiteSpace(password) || password.Length < MinPasswordLength)
        {
            return Error.Validation(
                "Auth.WeakPassword",
                "La contraseña debe tener al menos 8 caracteres, incluyendo mayúsculas, minúsculas y un número.");
        }

        var hasUpper = false;
        var hasLower = false;
        var hasDigit = false;

        foreach (var ch in password)
        {
            if (char.IsUpper(ch)) hasUpper = true;
            else if (char.IsLower(ch)) hasLower = true;
            else if (char.IsDigit(ch)) hasDigit = true;
        }

        if (!hasUpper || !hasLower || !hasDigit)
        {
            return Error.Validation(
                "Auth.WeakPassword",
                "La contraseña debe incluir al menos una letra mayúscula, una minúscula y un número.");
        }

        return null;
    }

    internal static string GenerateSecureToken()
    {
        var bytes = RandomNumberGenerator.GetBytes(TokenByteLength);
        return Convert.ToBase64String(bytes)
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');
    }

    internal static string ComputeTokenHash(string rawToken)
    {
        var bytes = Encoding.UTF8.GetBytes(rawToken);
        var hash = SHA256.HashData(bytes);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}
