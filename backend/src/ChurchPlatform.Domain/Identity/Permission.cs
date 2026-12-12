using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Identity;

public sealed class Permission : BaseEntity
{
    private Permission() { }

    public string Code { get; private set; } = string.Empty;
    public string Module { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;

    public static Permission Create(string code, string module, string description)
    {
        if (string.IsNullOrWhiteSpace(code))
        {
            throw new DomainException("Permission.InvalidCode", "Permission code is required.");
        }

        return new Permission
        {
            Code = code.Trim().ToLowerInvariant(),
            Module = module.Trim(),
            Description = description.Trim()
        };
    }
}
