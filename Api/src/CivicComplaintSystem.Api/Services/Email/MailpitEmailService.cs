using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace CivicComplaintSystem.Api.Services.Email;

internal sealed class MailpitEmailService : IEmailService
{
    public async Task SendAsync(string recipient, string subject, string body,
        CancellationToken cancellationToken = default)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(TimeSpan.FromSeconds(15));
        var ct = timeout.Token;

        using var message = new MimeMessage();
        message.From.Add(new MailboxAddress("CivicLink", "noreply@example.invalid"));
        message.To.Add(new MailboxAddress("", recipient));
        message.Subject = subject;
        message.Body = new TextPart("plain") { Text = body };

        using var client = new SmtpClient();
        await client.ConnectAsync("127.0.0.1", 1025, SecureSocketOptions.None, ct);
        await client.SendAsync(message, ct);
        await client.DisconnectAsync(true, ct);
    }
}
