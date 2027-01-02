using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

// ---- Takvim ve hatırlatıcılar ----
public record ReminderUpsertDto(int? FieldId, ActivityType Type, string? Title, DateOnly Date, int RemindDaysBefore, string? Note) : IDto;
public record ReminderDto(int Id, int? FieldId, string? FieldName, ActivityType Type, string Title, DateOnly Date, int RemindDaysBefore,
    string? Note, DateTime? DoneAt) : IDto;

/// <summary>Takvimde tek satır. Kind: Gorev (çiftçinin hatırlatıcısı), Recete (son uygulama günü), Destek, Hibe, Sigorta, Police.
/// Level: info, warning, danger. RemindOffsets: kaç gün önce bildirim gider (0 = aynı gün).</summary>
public record CalendarEventDto(string Key, string Kind, DateOnly Date, string Title, string? Text, int? FieldId, string? FieldName,
    string? Link, string Level, bool Done, List<int> RemindOffsets, int? ReminderId = null, ActivityType? TaskType = null) : IDto;

// ---- Destek, hibe ve sigorta programları ----
public record SupportProgramUpsertDto(SupportKind Kind, string Title, string? Institution, string? Summary, string? Amount,
    DateOnly? ApplyStart, DateOnly? ApplyEnd, string? DateNote, string? Crops, string? Provinces, int? MinAge, int? MaxAge,
    bool RequiresCks, decimal? MinDecare, string? HowToApply, string? Url, string? Source, bool IsActive) : IDto;
public record EligibilityCheckDto(string Label, bool? Ok, string Detail) : IDto;
public record EligibilityDto(EligibilityStatus Status, List<EligibilityCheckDto> Checks, List<string> MatchingFields) : IDto;
/// <summary>Phase: Yakinda (başvuru açılmadı), Acik, Kapandi, Belirsiz (tarih açıklanmadı).</summary>
public record SupportProgramDto(int Id, SupportKind Kind, string Title, string Institution, string Summary, string? Amount,
    DateOnly? ApplyStart, DateOnly? ApplyEnd, string? DateNote, List<string> Crops, List<string> Provinces, int? MinAge, int? MaxAge,
    bool RequiresCks, decimal? MinDecare, string? HowToApply, string? Url, string? Source, bool IsActive, DateTime UpdatedAt,
    string Phase, int? DaysLeft, EligibilityDto? Eligibility) : IDto;
/// <summary>Uygunluk kontrolü için çiftçinin beyanı.</summary>
public record FarmProfileDto(int? BirthYear, bool? CksRegistered) : IDto;

// ---- Tarım sigortası (TARSİM) poliçeleri ----
public record InsurancePolicyUpsertDto(int? FieldId, string? PolicyNo, string? Company, string? Crop, string? Coverage,
    DateOnly StartDate, DateOnly EndDate, string? Note) : IDto;
/// <summary>Status: Aktif, Bitiyor (30 gün içinde), Bitti, Baslamadi.</summary>
public record InsurancePolicyDto(int Id, int? FieldId, string? FieldName, string? PolicyNo, string? Company, string? Crop, string? Coverage,
    DateOnly StartDate, DateOnly EndDate, string? Note, string Status, int DaysLeft) : IDto;
/// <summary>Sigorta özeti: poliçeler ve güncel poliçesi olmayan araziler.</summary>
public record InsuranceOverviewDto(List<InsurancePolicyDto> Policies, List<UninsuredFieldDto> UninsuredFields) : IDto;
public record UninsuredFieldDto(int Id, string Name, string Crop, decimal AreaDecare) : IDto;

// ---- Telefon bildirimleri (Web Push) ----
public record PushKeyDto(string PublicKey, bool Enabled) : IDto;
public record PushSubscribeDto(string Endpoint, string P256dh, string Auth, string? UserAgent) : IDto;
public record PushStatusDto(int Devices) : IDto;
