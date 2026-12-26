using System.ComponentModel.DataAnnotations;
using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Application.Communications.DTOs;

public sealed record CreateMediaProjectRequest(
    [Required(ErrorMessage = "El nombre del proyecto es obligatorio."), MaxLength(150, ErrorMessage = "El nombre no puede superar los 150 caracteres.")] string Name,
    [MaxLength(1000, ErrorMessage = "La descripción no puede superar los 1000 caracteres.")] string Description,
    DateTimeOffset? EventDateUtc);

public sealed record MediaProjectDto(
    Guid Id,
    Guid MinistryId,
    string Name,
    string Description,
    DateTimeOffset? EventDateUtc,
    bool IsArchived,
    DateTimeOffset CreatedAtUtc);

public sealed record CreateCoordinationTaskRequest(
    Guid? MediaProjectId,
    [Required(ErrorMessage = "El título de la tarea es obligatorio."), MaxLength(200, ErrorMessage = "El título no puede superar los 200 caracteres.")] string Title,
    [MaxLength(2000, ErrorMessage = "La descripción no puede superar los 2000 caracteres.")] string Description,
    TaskPriority Priority,
    Guid? AssignedUserId,
    DateTimeOffset? DueDateUtc);

public sealed record UpdateCoordinationTaskStatusRequest(CoordinationTaskStatus Status);

public sealed record CoordinationTaskDto(
    Guid Id,
    Guid MinistryId,
    Guid? MediaProjectId,
    string Title,
    string Description,
    string Status,
    string Priority,
    Guid? AssignedUserId,
    DateTimeOffset? DueDateUtc,
    DateTimeOffset CreatedAtUtc);
