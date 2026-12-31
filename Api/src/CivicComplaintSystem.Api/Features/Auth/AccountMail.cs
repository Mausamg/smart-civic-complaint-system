using System.ComponentModel.DataAnnotations;
using System.Threading.Channels;
using CivicComplaintSystem.Api.Features.Users;
using CivicComplaintSystem.Api.Services.Email;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Caching.Memory;

namespace CivicComplaintSystem.Api.Features.Auth;

public sealed class AccountMailRequest
{
    [Required, EmailAddress, MaxLength(256)]
    public string Email { get; init; } = string.Empty;
}

public sealed class AccountMail(IServiceScopeFactory scopes, IMemoryCache cache,
    ILogger<AccountMail> logger, IEmailService? sender = null) : BackgroundService
{
    private readonly Channel<(string Email, bool Reset)> jobs =
        Channel.CreateBounded<(string, bool)>(128);

    public bool Queue(string email, bool reset) =>
        sender is not null && jobs.Writer.TryWrite((email.Trim(), reset));

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        if (sender is null) return;
        await foreach (var (email, reset) in jobs.Reader.ReadAllAsync(ct))
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
                var user = await users.FindByEmailAsync(email);
                if (user is null || !user.IsActive || string.IsNullOrWhiteSpace(user.Email)) continue;
                if (reset ? !user.EmailConfirmed : user.EmailConfirmed) continue;

                var key = ("account-mail", user.Id, reset);
                if (cache.TryGetValue(key, out _)) continue;

                var token = reset ? await users.GeneratePasswordResetTokenAsync(user)
                                  : await users.GenerateEmailConfirmationTokenAsync(user);
                var page = reset ? "reset-password" : "verify-email";
                var title = reset ? "Reset your CivicLink password" : "Verify your CivicLink email";
                var link = $"http://127.0.0.1:5173/{page}#userId={user.Id}&token={Uri.EscapeDataString(token)}";
                await sender.SendAsync(user.Email, title,
                    $"{title} within 30 minutes:\n\n{link}\n\nIf you did not request this, ignore this email.", ct);
                cache.Set(key, true, TimeSpan.FromMinutes(1));
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { return; }
            catch (Exception)
            {
                logger.LogWarning("Could not deliver an account email.");
            }
        }
    }
}
