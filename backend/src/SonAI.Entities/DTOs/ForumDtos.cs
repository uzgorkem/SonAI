using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

public record ForumCategoryDto(int Id, string Name, string? Description, string Icon, int SortOrder, bool IsActive,
    int TopicCount, int ReplyCount, DateTime? LastActivityAt, string? LastTopicTitle) : IDto;
public record ForumCategoryUpsertDto(string Name, string? Description, string? Icon, int SortOrder, bool IsActive = true) : IDto;

public record ForumAuthorDto(int Id, string Name, UserRole Role, string? CompanyName, string? District) : IDto;

public record ForumTopicListItemDto(int Id, int CategoryId, string CategoryName, string Title, string Excerpt, ForumAuthorDto Author,
    int ReplyCount, int ViewCount, bool IsPinned, bool IsLocked, bool IsHidden, bool IsSolved, bool HasEngineerReply,
    string? Crop, DateTime CreatedAt, DateTime LastActivityAt) : IDto;

public record ForumReplyDto(int Id, ForumAuthorDto Author, string Body, bool IsAccepted, bool IsHidden, DateTime CreatedAt, DateTime? UpdatedAt,
    bool CanEdit) : IDto;

public record ForumTopicDto(int Id, int CategoryId, string CategoryName, string Title, string Body, string? PhotoUrl, string? Crop,
    ForumAuthorDto Author, bool IsPinned, bool IsLocked, bool IsHidden, int ViewCount, DateTime CreatedAt, DateTime? UpdatedAt,
    List<ForumReplyDto> Replies, bool CanEdit, bool CanModerate, bool CanAccept, bool CanReply) : IDto;

public record ForumTopicPageDto(List<ForumTopicListItemDto> Items, int Total, int Page, int PageSize) : IDto;
public record ForumTopicCreateDto(int CategoryId, string Title, string Body, string? PhotoUrl, string? Crop) : IDto;
public record ForumTopicUpdateDto(int CategoryId, string Title, string Body, string? Crop) : IDto;
public record ForumReplyUpsertDto(string Body) : IDto;
public record ForumModerateDto(bool? IsPinned, bool? IsLocked, bool? IsHidden) : IDto;

public record AdminStatsDto(int Farmers, int Engineers, int Admins, int Fields, int Topics, int Replies, int HiddenItems,
    int Conversations, int Messages, int PendingFollows) : IDto;
public record AdminUserDto(int Id, string FullName, UserRole Role, string? Phone, string? Email, string? CompanyName, string? District,
    bool HasDiploma, DateTime CreatedAt) : IDto;
