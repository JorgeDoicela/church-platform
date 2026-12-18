using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Identity;

public sealed class Ministry : AuditableEntity
{
    private Ministry() { }

    public string Code { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;

    public static Ministry Create(string code, string name, string description)
    {
        if (string.IsNullOrWhiteSpace(code))
        {
            throw new DomainException("Ministry.InvalidCode", "El código del ministerio es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Ministry.InvalidName", "El nombre del ministerio es obligatorio.");
        }

        return new Ministry
        {
            Code = code.Trim().ToLowerInvariant(),
            Name = name.Trim(),
            Description = description.Trim(),
            IsActive = true
        };
    }

    public void Deactivate() => IsActive = false;
    public void Activate() => IsActive = true;
}
