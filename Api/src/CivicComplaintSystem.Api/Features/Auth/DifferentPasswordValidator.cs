using CivicComplaintSystem.Api.Features.Users;
using Microsoft.AspNetCore.Identity;

namespace CivicComplaintSystem.Api.Features.Auth;

public sealed class DifferentPasswordValidator : IPasswordValidator<ApplicationUser>
{
    public Task<IdentityResult> ValidateAsync(
        UserManager<ApplicationUser> manager, ApplicationUser user, string? password)
    {
        var hash = user.PasswordHash;
        if (password is null || string.IsNullOrEmpty(hash))
            return Task.FromResult(IdentityResult.Success);

        var result = manager.PasswordHasher.VerifyHashedPassword(user, hash, password);
        if (result == PasswordVerificationResult.Failed)
            return Task.FromResult(IdentityResult.Success);

        return Task.FromResult(IdentityResult.Failed(new IdentityError
        {
            Code = "PasswordUnchanged",
            Description = "Choose a password different from your current password."
        }));
    }
}
