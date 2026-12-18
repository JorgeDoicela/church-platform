using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Communications.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Application.Communications.Services;

public interface IMediaProjectService
{
    Task<Result<IReadOnlyList<MediaProjectDto>>> ListAsync(Guid ministryId, bool includeArchived, CancellationToken cancellationToken = default);
    Task<Result<MediaProjectDto>> CreateAsync(Guid ministryId, CreateMediaProjectRequest request, CancellationToken cancellationToken = default);
    Task<Result> ArchiveAsync(Guid ministryId, Guid projectId, CancellationToken cancellationToken = default);
}

public sealed class MediaProjectService(
    IMediaProjectRepository projectRepository,
    IUnitOfWork unitOfWork) : IMediaProjectService
{
    public async Task<Result<IReadOnlyList<MediaProjectDto>>> ListAsync(Guid ministryId, bool includeArchived, CancellationToken cancellationToken = default)
    {
        var projects = await projectRepository.ListByMinistryAsync(ministryId, includeArchived, cancellationToken);
        var dtos = projects.Select(MapToDto).ToArray();
        return Result.Success<IReadOnlyList<MediaProjectDto>>(dtos);
    }

    public async Task<Result<MediaProjectDto>> CreateAsync(Guid ministryId, CreateMediaProjectRequest request, CancellationToken cancellationToken = default)
    {
        var project = MediaProject.Create(ministryId, request.Name, request.Description, request.EventDateUtc);
        await projectRepository.AddAsync(project, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(project);
    }

    public async Task<Result> ArchiveAsync(Guid ministryId, Guid projectId, CancellationToken cancellationToken = default)
    {
        var project = await projectRepository.GetByIdAsync(projectId, cancellationToken);
        if (project is null || project.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("Communications.Project.NotFound", "No se encontró el proyecto multimedia."));
        }

        project.Archive();
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    private static MediaProjectDto MapToDto(MediaProject project) => new(
        project.Id,
        project.MinistryId,
        project.Name,
        project.Description,
        project.EventDateUtc,
        project.IsArchived,
        project.CreatedAtUtc);
}
