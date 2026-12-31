using System.Net;
using System.Threading.Channels;
using CivicComplaintSystem.Api.Services.Email;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.WebUtilities;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using CivicComplaintSystem.Api.Data;
using CivicComplaintSystem.Api.Features.Users;
using CivicComplaintSystem.Tests.Infrastructure;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CivicComplaintSystem.Tests.Integration;

public sealed class ChangePasswordTests : IAsyncLifetime
{
    private sealed class Inbox : IEmailService
    {
        public readonly Channel<(string To, string Body)> Messages =
            Channel.CreateUnbounded<(string, string)>();

        public Task SendAsync(string recipient, string subject, string body,
            CancellationToken cancellationToken = default) =>
            Messages.Writer.WriteAsync((recipient, body), cancellationToken).AsTask();
    }

    [Fact]
    public async Task AccountEmailsUseGenericResponsesAndWorkingLinks()
    {
        var inbox = new Inbox();
        using var api = factory.WithWebHostBuilder(b => b.ConfigureServices(s =>
            s.AddSingleton<IEmailService>(inbox)));
        using var http = api.CreateClient(new WebApplicationFactoryClientOptions
            { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
        var email = await CreateUser(Password());

        async Task<string> Request(string action, string address)
        {
            using var r = await http.PostAsJsonAsync("/api/auth/" + action, new { email = address });
            Assert.Equal(HttpStatusCode.Accepted, r.StatusCode);
            return await r.Content.ReadAsStringAsync();
        }

        async Task<(Guid Id, string Token)> Read(string page)
        {
            var item = await inbox.Messages.Reader.ReadAsync().AsTask().WaitAsync(TimeSpan.FromSeconds(10));
            Assert.Equal(email, item.To);
            var link = new Uri(item.Body.Split('\n')[2]);
            Assert.Equal("http://127.0.0.1:5173/" + page, link.GetLeftPart(UriPartial.Path));
            Assert.Empty(link.Query);
            var data = QueryHelpers.ParseQuery(link.Fragment[1..]);
            return (Guid.Parse(data["userId"].ToString()), data["token"].ToString());
        }

        var generic = await Request("forgot-password", $"{Guid.NewGuid():N}@example.invalid");
        Assert.Equal(generic, await Request("forgot-password", email));
        Assert.Equal(generic, await Request("resend-verification", email));
        Assert.Equal(generic, await Request("resend-verification", email));
        var verify = await Read("verify-email");
        using var confirmed = await http.PostAsJsonAsync("/api/auth/confirm-email",
            new { userId = verify.Id, token = verify.Token });
        Assert.Equal(HttpStatusCode.OK, confirmed.StatusCode);
        Assert.Equal(generic, await Request("forgot-password", email));
        var reset = await Read("reset-password");
        var next = Password();
        using var result = await http.PostAsJsonAsync("/api/auth/reset-password",
            new { userId = reset.Id, token = reset.Token, newPassword = next });
        Assert.Equal(HttpStatusCode.OK, result.StatusCode);
        await Login(email, next);
        using var limited = await http.PostAsJsonAsync("/api/auth/forgot-password", new { email });
        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
    }

    private const string Endpoint = "/api/auth/change-password";
    private readonly TestApiFactory factory = new();
    private readonly List<Guid> createdUsers = [];
    private HttpClient client = null!;

    public async Task InitializeAsync()
    {
        await using var db = new AppDbContext(PostgresTestDb.CreateOptions());
        await db.Database.MigrateAsync();
        client = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost"),
            AllowAutoRedirect = false
        });
    }

    public async Task DisposeAsync()
    {
        try
        {
            if (createdUsers.Count > 0)
            {
                using var scope = factory.Services.CreateScope();
                var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
                foreach (var id in createdUsers)
                {
                    var user = await users.FindByIdAsync(id.ToString());
                    if (user is not null)
                        Assert.True((await users.DeleteAsync(user)).Succeeded);
                }
            }
        }
        finally
        {
            client?.Dispose();
            await factory.DisposeAsync();
        }
    }

    private static string Password() => $"Test!7a{Guid.NewGuid():N}";

    private async Task<string> CreateUser(string password, string role = AppRoles.Citizen)
    {
        using var scope = factory.Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var email = $"change-{Guid.NewGuid():N}@example.invalid";
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(), FirstName = "Test", LastName = "Account",
            UserName = email, Email = email
        };
        Assert.True((await users.CreateAsync(user, password)).Succeeded);
        createdUsers.Add(user.Id);
        Assert.True((await users.AddToRoleAsync(user, role)).Succeeded);
        return email;
    }

    private async Task<string> Login(string email, string password)
    {
        using var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var data = await response.Content.ReadFromJsonAsync<JsonElement>();
        return data.GetProperty("accessToken").GetString()!;
    }

    private async Task<HttpStatusCode> Me(string token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/auth/me");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await client.SendAsync(request);
        return response.StatusCode;
    }

    private async Task<HttpStatusCode> Change(string? token, string currentPassword, string newPassword)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, Endpoint)
        {
            Content = JsonContent.Create(new { currentPassword, newPassword })
        };
        if (token is not null)
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        using var response = await client.SendAsync(request);
        if (response.IsSuccessStatusCode)
        {
            var data = await response.Content.ReadFromJsonAsync<JsonElement>();
            Assert.True(data.GetProperty("passwordChanged").GetBoolean());
        }
        return response.StatusCode;
    }

    [Fact]
    public async Task ResetRejectsCurrentPasswordAndAllowsRetryWithSameLink()
    {
        var current = Password();
        var email = await CreateUser(current);
        using var scope = factory.Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = (await users.FindByEmailAsync(email))!;
        var confirmation = await users.GenerateEmailConfirmationTokenAsync(user);
        Assert.True((await users.ConfirmEmailAsync(user, confirmation)).Succeeded);
        var jwt = await Login(email, current);
        var token = await users.GeneratePasswordResetTokenAsync(user);

        Task<HttpResponseMessage> Reset(string code, string password) =>
            client.PostAsJsonAsync("/api/auth/reset-password",
                new { userId = user.Id, token = code, newPassword = password });

        using var invalid = await Reset("invalid", current);
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        Assert.Contains("invalid or expired", await invalid.Content.ReadAsStringAsync());

        using var same = await Reset(token, current);
        Assert.Equal(HttpStatusCode.BadRequest, same.StatusCode);
        Assert.Contains("different from your current password", await same.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.OK, await Me(jwt));

        var next = Password();
        using var retry = await Reset(token, next);
        Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, await Me(jwt));
        await Login(email, next);
    }

    [Fact]
    public async Task ResetRequiresConfirmedEmailAndRevokesSessionsAndUsedLinks()
    {
        var old = Password();
        var next = Password();
        var email = await CreateUser(old);
        var jwt = await Login(email, old);
        using var scope = factory.Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = (await users.FindByEmailAsync(email))!;

        async Task<HttpStatusCode> Reset(string token, string password)
        {
            using var response = await client.PostAsJsonAsync("/api/auth/reset-password",
                new { userId = user.Id, token, newPassword = password });
            return response.StatusCode;
        }

        var early = await users.GeneratePasswordResetTokenAsync(user);
        Assert.Equal(HttpStatusCode.BadRequest, await Reset(early, next));
        var confirmation = await users.GenerateEmailConfirmationTokenAsync(user);
        Assert.True((await users.ConfirmEmailAsync(user, confirmation)).Succeeded);
        var token = await users.GeneratePasswordResetTokenAsync(user);
        Assert.Equal(HttpStatusCode.BadRequest, await Reset("invalid", next));
        Assert.Equal(HttpStatusCode.BadRequest, await Reset(token, "onlylowercase"));
        Assert.Equal(HttpStatusCode.OK, await Me(jwt));
        Assert.Equal(HttpStatusCode.OK, await Reset(token, next));
        Assert.Equal(HttpStatusCode.Unauthorized, await Me(jwt));
        Assert.Equal(HttpStatusCode.BadRequest, await Reset(token, old));
        Assert.Equal(HttpStatusCode.OK, await Me(await Login(email, next)));
    }

    [Fact]
    public async Task EmailConfirmationRejectsWrongUserWrongPurposeAndReplay()
    {
        var email = await CreateUser(Password());
        var other = await CreateUser(Password());
        using var scope = factory.Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = (await users.FindByEmailAsync(email))!;
        var second = (await users.FindByEmailAsync(other))!;

        async Task<HttpStatusCode> Confirm(Guid userId, string token)
        {
            using var result = await client.PostAsJsonAsync("/api/auth/confirm-email",
                new { userId, token });
            return result.StatusCode;
        }

        var code = await users.GenerateEmailConfirmationTokenAsync(user);
        var reset = await users.GeneratePasswordResetTokenAsync(user);
        Assert.Equal(HttpStatusCode.BadRequest, await Confirm(second.Id, code));
        Assert.Equal(HttpStatusCode.BadRequest, await Confirm(user.Id, reset));
        Assert.Equal(HttpStatusCode.OK, await Confirm(user.Id, code));
        Assert.Equal(HttpStatusCode.BadRequest, await Confirm(user.Id, code));

        using var check = factory.Services.CreateScope();
        var reader = check.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        Assert.True((await reader.FindByEmailAsync(email))!.EmailConfirmed);
        Assert.False((await reader.FindByEmailAsync(other))!.EmailConfirmed);
    }

    [Fact]
    public async Task RequiresAuthentication()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, await Change(null, Password(), Password()));
    }

    [Theory]
    [InlineData(AppRoles.Citizen)]
    [InlineData(AppRoles.Staff)]
    [InlineData(AppRoles.Admin)]
    public async Task ChangesOnlySignedInUserAndExpiresAllTheirOldTokens(string role)
    {
        var old = Password();
        var next = Password();
        var email = await CreateUser(old, role);
        var token = await Login(email, old);
        var second = await Login(email, old);
        var other = await Login(await CreateUser(old), old);
        Assert.Equal(HttpStatusCode.OK, await Me(second));
        Assert.Equal(HttpStatusCode.OK, await Change(token, old, next));

        Assert.Equal(HttpStatusCode.Unauthorized, await Me(token));
        Assert.Equal(HttpStatusCode.Unauthorized, await Me(second));
        Assert.Equal(HttpStatusCode.Unauthorized, await Change(token, next, old));
        Assert.Equal(HttpStatusCode.OK, await Me(other));
        using var rejected = await client.PostAsJsonAsync("/api/auth/login", new { email, password = old });
        Assert.Equal(HttpStatusCode.Unauthorized, rejected.StatusCode);
        Assert.Equal(HttpStatusCode.OK, await Me(await Login(email, next)));
    }

    [Fact]
    public async Task RejectsWrongCurrentReusedShortAndWeakPasswordsWithoutSigningOut()
    {
        var old = Password();
        var email = await CreateUser(old);
        var token = await Login(email, old);
        Assert.Equal(HttpStatusCode.BadRequest, await Change(token, Password(), Password()));
        Assert.Equal(HttpStatusCode.BadRequest, await Change(token, old, old));
        Assert.Equal(HttpStatusCode.BadRequest, await Change(token, old, "Aa!6789"));
        Assert.Equal(HttpStatusCode.BadRequest, await Change(token, old, "onlylowercase"));
        Assert.Equal(HttpStatusCode.BadRequest, await Change(token, old, Password() + new string('x', 256)));
        Assert.Equal(HttpStatusCode.OK, await Me(token));
        Assert.Equal(HttpStatusCode.OK, await Me(await Login(email, old)));
    }

    [Fact]
    public async Task LimitsAttemptsPerAccount()
    {
        var old = Password();
        var token = await Login(await CreateUser(old), old);
        for (var i = 0; i < 5; i++)
            Assert.Equal(HttpStatusCode.BadRequest, await Change(token, old, old));
        Assert.Equal(HttpStatusCode.TooManyRequests, await Change(token, old, Password()));

        var other = await Login(await CreateUser(old), old);
        Assert.Equal(HttpStatusCode.OK, await Change(other, old, Password()));
    }
}
