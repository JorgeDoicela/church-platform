using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Broadcasting;

public sealed class BroadcastPrayerRequest : AuditableEntity
{
    private BroadcastPrayerRequest() { }

    public Guid BroadcastId { get; private set; }
    public LiveBroadcast Broadcast { get; private set; } = null!;
    public string? RequesterName { get; private set; }
    public bool IsAnonymous { get; private set; }
    public string RequestText { get; private set; } = string.Empty;
    public string? ContactInfo { get; private set; }
    public PrayerRequestStatus Status { get; private set; }
    public Guid? ReviewedByUserId { get; private set; }
    public DateTimeOffset? ReviewedAtUtc { get; private set; }

    public static BroadcastPrayerRequest Create(
        Guid broadcastId,
        string? requesterName,
        bool isAnonymous,
        string requestText,
        string? contactInfo)
    {
        if (broadcastId == Guid.Empty)
        {
            throw new DomainException("BroadcastPrayerRequest.InvalidBroadcast", "El identificador de la transmisión es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(requestText) || requestText.Trim().Length > 1500)
        {
            throw new DomainException("BroadcastPrayerRequest.InvalidText", "El texto de la petición de oración es obligatorio y no debe superar los 1500 caracteres.");
        }

        var normalizedName = isAnonymous || string.IsNullOrWhiteSpace(requesterName)
            ? null
            : requesterName.Trim()[..Math.Min(requesterName.Trim().Length, 120)];

        var normalizedContact = string.IsNullOrWhiteSpace(contactInfo)
            ? null
            : contactInfo.Trim()[..Math.Min(contactInfo.Trim().Length, 200)];

        return new BroadcastPrayerRequest
        {
            BroadcastId = broadcastId,
            RequesterName = normalizedName,
            IsAnonymous = isAnonymous || normalizedName is null,
            RequestText = requestText.Trim(),
            ContactInfo = normalizedContact,
            Status = PrayerRequestStatus.Pending
        };
    }

    public void UpdateStatus(PrayerRequestStatus newStatus, Guid? reviewedByUserId, DateTimeOffset reviewedAtUtc)
    {
        Status = newStatus;
        ReviewedByUserId = reviewedByUserId;
        ReviewedAtUtc = reviewedAtUtc;
    }
}
