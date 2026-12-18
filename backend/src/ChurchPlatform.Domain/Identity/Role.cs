using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Identity;

public sealed class Role : AuditableEntity
{
    private readonly List<RolePermission> _rolePermissions = [];

    private Role() { }

    public string Name { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public bool IsSystemRole { get; private set; }

    public IReadOnlyCollection<RolePermission> RolePermissions => _rolePermissions.AsReadOnly();

    public static Role Create(string name, string description, bool isSystemRole = false)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Role.InvalidName", "El nombre del rol es obligatorio.");
        }

        return new Role
        {
            Name = name.Trim(),
            Description = description.Trim(),
            IsSystemRole = isSystemRole
        };
    }

    public void GrantPermission(Guid permissionId)
    {
        if (_rolePermissions.Any(rp => rp.PermissionId == permissionId))
        {
            return;
        }

        _rolePermissions.Add(new RolePermission(Id, permissionId));
    }

    public void RevokePermission(Guid permissionId)
    {
        _rolePermissions.RemoveAll(rp => rp.PermissionId == permissionId);
    }
}

public sealed class RolePermission
{
    private RolePermission() { }

    public RolePermission(Guid roleId, Guid permissionId)
    {
        RoleId = roleId;
        PermissionId = permissionId;
    }

    public Guid RoleId { get; private set; }
    public Role Role { get; private set; } = null!;
    public Guid PermissionId { get; private set; }
    public Permission Permission { get; private set; } = null!;
}
