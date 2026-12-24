using System.Net;
using System.Net.Mail;
using System.Text;
using ChurchPlatform.Application.Common.Interfaces;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ChurchPlatform.Infrastructure.Email;

public sealed class EmailOptions
{
    public const string SectionName = "Email";

    public string PublicAppBaseUrl { get; init; } = "http://localhost:4200";
    public int TokenExpirationMinutes { get; init; } = 30;
    public string FromAddress { get; init; } = "no-reply@iglesiasoberanosenor.org";
    public string FromName { get; init; } = "Iglesia Bautista Soberano Señor";
    public string SmtpHost { get; init; } = string.Empty;
    public int SmtpPort { get; init; } = 587;
    public bool EnableSsl { get; init; } = true;
    public string Username { get; init; } = string.Empty;
    public string Password { get; init; } = string.Empty;
}

public sealed class PasswordResetLinkBuilder(IOptions<EmailOptions> options) : IPasswordResetLinkBuilder
{
    private readonly EmailOptions _options = options.Value;

    public int TokenExpirationMinutes => _options.TokenExpirationMinutes is > 0 and <= 120
        ? _options.TokenExpirationMinutes
        : 30;

    public string BuildResetUrl(string rawToken)
    {
        var baseUrl = string.IsNullOrWhiteSpace(_options.PublicAppBaseUrl)
            ? "http://localhost:4200"
            : _options.PublicAppBaseUrl.TrimEnd('/');

        return $"{baseUrl}/auth/reset-password?token={Uri.EscapeDataString(rawToken)}";
    }
}

public sealed class SmtpEmailSender(
    IOptions<EmailOptions> options,
    IHostEnvironment hostEnvironment,
    ILogger<SmtpEmailSender> logger) : IEmailSender
{
    private readonly EmailOptions _options = options.Value;

    public async Task SendPasswordResetEmailAsync(
        PasswordResetEmailMessage message,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_options.SmtpHost))
        {
            if (hostEnvironment.IsDevelopment())
            {
                logger.LogWarning(
                    "SMTP no configurado en Development. Enlace de recuperación generado para {Email} (expira en {Minutes} min): {ResetUrl}",
                    message.ToEmail,
                    message.ExpirationMinutes,
                    message.ResetUrl);
                return;
            }

            throw new InvalidOperationException(
                "Email:SmtpHost no está configurado. Define la configuración SMTP en /etc/church_platform/appsettings.Production.json o mediante variables de entorno.");
        }

        using var mail = new MailMessage
        {
            From = new MailAddress(_options.FromAddress, _options.FromName, Encoding.UTF8),
            Subject = "Restablecer contraseña — Portal de Ministerios IBSS",
            SubjectEncoding = Encoding.UTF8,
            BodyEncoding = Encoding.UTF8,
            IsBodyHtml = true,
            Body = BuildHtmlBody(message)
        };

        mail.To.Add(new MailAddress(message.ToEmail, message.RecipientName, Encoding.UTF8));

        var plainTextView = AlternateView.CreateAlternateViewFromString(
            BuildPlainTextBody(message),
            Encoding.UTF8,
            "text/plain");
        mail.AlternateViews.Add(plainTextView);

        using var smtpClient = new SmtpClient(_options.SmtpHost, _options.SmtpPort)
        {
            EnableSsl = _options.EnableSsl,
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Timeout = 15_000
        };

        if (!string.IsNullOrWhiteSpace(_options.Username))
        {
            smtpClient.UseDefaultCredentials = false;
            smtpClient.Credentials = new NetworkCredential(_options.Username, _options.Password);
        }

        await smtpClient.SendMailAsync(mail, cancellationToken);

        logger.LogInformation(
            "Correo de recuperación de contraseña enviado a {Email} vía {SmtpHost}:{SmtpPort}",
            message.ToEmail,
            _options.SmtpHost,
            _options.SmtpPort);
    }

    private static string BuildPlainTextBody(PasswordResetEmailMessage message)
    {
        return $"""
            Hola {message.RecipientName},

            Recibimos una solicitud para restablecer la contraseña de tu cuenta en el Portal de Ministerios de la Iglesia Bautista Soberano Señor.

            Para definir una nueva contraseña, abre el siguiente enlace (válido por {message.ExpirationMinutes} minutos):
            {message.ResetUrl}

            Si no solicitaste este cambio, puedes ignorar este correo. Tu contraseña actual seguirá intacta.

            Iglesia Bautista Soberano Señor
            """;
    }

    private static string BuildHtmlBody(PasswordResetEmailMessage message)
    {
        var safeName = WebUtility.HtmlEncode(message.RecipientName);
        var safeUrl = WebUtility.HtmlEncode(message.ResetUrl);

        return $"""
            <!DOCTYPE html>
            <html lang="es">
            <head>
              <meta charset="utf-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              <title>Restablecer contraseña</title>
            </head>
            <body style="margin:0;padding:32px 16px;background-color:#f4f7fb;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#040f26;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #dce4ef;border-radius:20px;overflow:hidden;">
                <tr>
                  <td style="padding:32px 32px 24px 32px;">
                    <p style="margin:0 0 8px 0;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#4a5970;">
                      IGLESIA BAUTISTA SOBERANO SEÑOR
                    </p>
                    <h1 style="margin:0 0 16px 0;font-size:24px;line-height:1.25;font-weight:700;color:#040f26;">
                      Restablecer contraseña
                    </h1>
                    <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#4a5970;">
                      Hola {safeName}, recibimos una solicitud para restablecer la contraseña de tu cuenta en el Portal de Ministerios.
                    </p>
                    <p style="margin:24px 0;">
                      <a href="{safeUrl}" style="display:inline-block;padding:12px 28px;background-color:#040f26;color:#ffffff;text-decoration:none;border-radius:9999px;font-size:14px;font-weight:600;">
                        Crear nueva contraseña
                      </a>
                    </p>
                    <p style="margin:0 0 12px 0;font-size:13px;line-height:1.6;color:#4a5970;">
                      Este enlace expirará en {message.ExpirationMinutes} minutos y es de un solo uso. Si el botón no funciona, copia y pega la siguiente dirección en tu navegador:
                    </p>
                    <p style="margin:0 0 20px 0;font-size:12px;line-height:1.5;word-break:break-all;color:#040f26;">
                      {safeUrl}
                    </p>
                    <p style="margin:0;padding-top:16px;border-top:1px solid #dce4ef;font-size:12px;line-height:1.5;color:#4a5970;">
                      Si no solicitaste este restablecimiento, ignora este mensaje. Tu contraseña actual permanecerá sin cambios.
                    </p>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """;
    }
}
