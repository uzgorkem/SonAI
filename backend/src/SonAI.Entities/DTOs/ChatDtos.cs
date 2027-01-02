using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

public record ChatContactDto(int UserId, string Name, UserRole Role, string? CompanyName, string? District, int? ConversationId) : IDto;

public record ConversationDto(int Id, int OtherUserId, string OtherName, UserRole OtherRole, string? OtherCompany, string? OtherDistrict,
    DateTime LastMessageAt, string? LastMessagePreview, int UnreadCount) : IDto;

public record ChatRefDto(ChatRefType Type, int Id, string Title, string? Subtitle) : IDto;

public record ChatMessageDto(int Id, int ConversationId, int SenderId, string? Text, ChatRefDto? Ref, DateTime CreatedAt, DateTime? ReadAt) : IDto;

public record ChatMessageSendDto(string? Text, ChatRefType? RefType = null, int? RefId = null) : IDto;

/// <summary>Mesaja eklenebilecek kayıtlar (konuşmadaki çiftçinin arazileri, reçeteleri, teşhisleri).</summary>
public record ChatShareablesDto(List<ChatRefDto> Fields, List<ChatRefDto> Prescriptions, List<ChatRefDto> Analyses) : IDto;

public record ChatReadDto(int ConversationId, int ReaderId, DateTime ReadAt, int Count) : IDto;
