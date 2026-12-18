using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Identity;

public sealed class User : AuditableEntity
{
    private readonly List<UserMinistryRole> _ministryRoles = [];

    private User() { }

    public string Email { get; private set; } = string.Empty;
    public string FullName { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;
    public bool IsSuperAdmin { get; private set; }

    public IReadOnlyCollection<UserMinistryRole> MinistryRoles => _ministryRoles.AsReadOnly();

    public static User Create(string email, string fullName, string passwordHash, bool isSuperAdmin = false)
    {
        if (string.IsNullOrWhiteSpace(email))
        {
            throw new DomainException("User.InvalidEmail", "El correo electrónico del usuario es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(fullName))
        {
            throw new DomainException("User.InvalidName", "El nombre completo del usuario es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(passwordHash))
        {
            throw new DomainException("User.InvalidPasswordHash", "El hash de contraseña es obligatorio.");
        }

        return new User
        {
            Email = email.Trim().ToLowerInvariant(),
            FullName = fullName.Trim(),
            PasswordHash = passwordHash,
            IsActive = true,
            IsSuperAdmin = isSuperAdmin
        };
    }

    public void AssignRole(Guid roleId, Guid? ministryId)
    {
        if (_ministryRoles.Any(r => r.RoleId == roleId && r.MinistryId == ministryId))
        {
            return;
        }

        _ministryRoles.Add(new UserMinistryRole(Id, roleId, ministryId));
    }

    public void Deactivate() => IsActive = false;
}

public sealed class UserMinistryRole : BaseEntity
{
    private UserMinistryRole() { }

    public UserMinistryRole(Guid userId, Guid roleId, Guid? ministryId)
    {
        UserId = userId;
        RoleId = roleId;
        MinistryId = ministryId;
    }

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public Guid RoleId { get; private set; }
    public Role Role { get; private set; } = null!;
    public Guid? MinistryId { get; private set; }
    public Ministry? Ministry { get; private set; }
}
