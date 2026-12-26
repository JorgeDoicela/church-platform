using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Sermons.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Sermons;

namespace ChurchPlatform.Application.Sermons.Services;

public interface ISermonSeriesService
{
    Task<Result<IReadOnlyList<SermonSeriesDto>>> ListByMinistryAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task<Result<SermonSeriesDto>> CreateAsync(Guid ministryId, CreateSermonSeriesRequest request, CancellationToken cancellationToken = default);
    Task<Result<SermonSeriesDto>> UpdateAsync(Guid ministryId, Guid seriesId, UpdateSermonSeriesRequest request, CancellationToken cancellationToken = default);
    Task<Result> DeleteAsync(Guid ministryId, Guid seriesId, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<PublicSermonSeriesDto>>> ListPublicAsync(CancellationToken cancellationToken = default);
}

public sealed class SermonSeriesService(
    ISermonSeriesRepository seriesRepository,
    IMinistryRepository ministryRepository,
    IUnitOfWork unitOfWork) : ISermonSeriesService
{
    public async Task<Result<IReadOnlyList<SermonSeriesDto>>> ListByMinistryAsync(
        Guid ministryId,
        CancellationToken cancellationToken = default)
    {
        var items = await seriesRepository.ListByMinistryWithCountsAsync(ministryId, cancellationToken);
        return Result.Success<IReadOnlyList<SermonSeriesDto>>(
            items.Select(x => MapToDto(x.Series, x.TotalSermons, x.PublishedSermons)).ToList());
    }

    public async Task<Result<SermonSeriesDto>> CreateAsync(
        Guid ministryId,
        CreateSermonSeriesRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Error.NotFound("Ministry.NotFound", "El ministerio especificado no existe.");
        }

        var series = SermonSeries.Create(
            ministryId,
            request.Title,
            request.Description,
            request.ScriptureRange,
            request.CoverImageUrl,
            request.DisplayOrder,
            request.CustomSlug);

        await EnsureUniqueSlugAsync(series, cancellationToken);

        await seriesRepository.AddAsync(series, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(series, 0, 0);
    }

    public async Task<Result<SermonSeriesDto>> UpdateAsync(
        Guid ministryId,
        Guid seriesId,
        UpdateSermonSeriesRequest request,
        CancellationToken cancellationToken = default)
    {
        var series = await seriesRepository.GetByIdAsync(seriesId, cancellationToken);
        if (series is null || series.MinistryId != ministryId)
        {
            return Error.NotFound("SermonSeries.NotFound", "No se encontró la serie solicitada.");
        }

        series.Update(
            request.Title,
            request.Description,
            request.ScriptureRange,
            request.CoverImageUrl,
            request.Status,
            request.DisplayOrder);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var refreshed = await seriesRepository.ListByMinistryWithCountsAsync(ministryId, cancellationToken);
        var match = refreshed.FirstOrDefault(x => x.Series.Id == seriesId);
        return MapToDto(series, match.TotalSermons, match.PublishedSermons);
    }

    public async Task<Result> DeleteAsync(Guid ministryId, Guid seriesId, CancellationToken cancellationToken = default)
    {
        var series = await seriesRepository.GetByIdAsync(seriesId, cancellationToken);
        if (series is null || series.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("SermonSeries.NotFound", "No se encontró la serie solicitada."));
        }

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await seriesRepository.DetachSermonsFromSeriesAsync(seriesId, ct);
            seriesRepository.Remove(series);
            await unitOfWork.SaveChangesAsync(ct);
        }, cancellationToken);
        return Result.Success();
    }

    public async Task<Result<IReadOnlyList<PublicSermonSeriesDto>>> ListPublicAsync(CancellationToken cancellationToken = default)
    {
        var items = await seriesRepository.ListPublicWithCountsAsync(cancellationToken);
        return Result.Success<IReadOnlyList<PublicSermonSeriesDto>>(
            items.Select(x => new PublicSermonSeriesDto(
                x.Series.Id,
                x.Series.Slug,
                x.Series.Title,
                x.Series.Description,
                x.Series.ScriptureRange,
                x.Series.CoverImageUrl,
                x.Series.Status,
                x.PublishedSermons)).ToList());
    }

    private async Task EnsureUniqueSlugAsync(SermonSeries series, CancellationToken cancellationToken)
    {
        if (!await seriesRepository.SlugExistsAsync(series.Slug, series.Id, cancellationToken))
        {
            return;
        }

        for (var attempt = 2; attempt <= 20; attempt++)
        {
            var candidate = $"{series.Slug}-{attempt}";
            if (!await seriesRepository.SlugExistsAsync(candidate, series.Id, cancellationToken))
            {
                series.EnsureUniqueSlugSuffix(attempt.ToString());
                return;
            }
        }

        series.EnsureUniqueSlugSuffix(Guid.NewGuid().ToString("N")[..6]);
    }

    private static SermonSeriesDto MapToDto(SermonSeries series, int totalSermons, int publishedSermons) => new(
        series.Id,
        series.MinistryId,
        series.Slug,
        series.Title,
        series.Description,
        series.ScriptureRange,
        series.CoverImageUrl,
        series.Status,
        series.DisplayOrder,
        totalSermons,
        publishedSermons,
        series.CreatedAtUtc,
        series.UpdatedAtUtc);
}
