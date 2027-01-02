using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.Concrete;

/// <summary>Takvim hatırlatıcısı: çiftçinin planladığı ekim, gübreleme, ilaçlama vb. iş.
/// Tarihten <see cref="RemindDaysBefore"/> gün önce ve iş günü telefona bildirim gider.</summary>
public class Reminder : BaseEntity, IAuditable
{
    public int UserId { get; set; }
    public User? User { get; set; }
    public int? FieldId { get; set; }
    public Field? Field { get; set; }
    public ActivityType Type { get; set; }
    public string Title { get; set; } = "";
    public DateOnly Date { get; set; }
    /// <summary>0 = yalnızca o gün; 1, 3, 7 = o kadar gün önce de hatırlat.</summary>
    public int RemindDaysBefore { get; set; } = 1;
    public string? Note { get; set; }
    public DateTime? DoneAt { get; set; }
}

/// <summary>Tarım ve Orman Bakanlığı desteği, hibe programı ya da TARSİM sigorta dönemi.
/// Resmi bir API olmadığı için sistem yöneticisi düzenler. Boş liste/alan = şart yok.</summary>
public class SupportProgram : BaseEntity, IAuditable
{
    public SupportKind Kind { get; set; }
    public string Title { get; set; } = "";
    public string Institution { get; set; } = "";
    public string Summary { get; set; } = "";
    /// <summary>Destek tutarı ya da oranı (ör. "%70 devlet prim desteği").</summary>
    public string? Amount { get; set; }
    public DateOnly? ApplyStart { get; set; }
    public DateOnly? ApplyEnd { get; set; }
    /// <summary>Tarih belirsizse açıklama (ör. "Tarih henüz açıklanmadı, geçen yıl mart ayındaydı").</summary>
    public string? DateNote { get; set; }
    /// <summary>Virgülle ayrılmış ürünler (boş = tüm ürünler).</summary>
    public string? Crops { get; set; }
    /// <summary>Virgülle ayrılmış iller (boş = tüm Türkiye).</summary>
    public string? Provinces { get; set; }
    public int? MinAge { get; set; }
    public int? MaxAge { get; set; }
    public bool RequiresCks { get; set; }
    public decimal? MinDecare { get; set; }
    /// <summary>Başvuru için yapılacaklar ve gereken belgeler (satır satır).</summary>
    public string? HowToApply { get; set; }
    public string? Url { get; set; }
    /// <summary>Bilginin kaynağı ve en son ne zaman doğrulandığı.</summary>
    public string? Source { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>Çiftçinin tarım sigortası (TARSİM) poliçesi. Bitişten önce hatırlatılır.</summary>
public class InsurancePolicy : BaseEntity, IAuditable
{
    public int UserId { get; set; }
    public User? User { get; set; }
    public int? FieldId { get; set; }
    public Field? Field { get; set; }
    public string? PolicyNo { get; set; }
    public string? Company { get; set; }
    public string? Crop { get; set; }
    /// <summary>Teminatlar (ör. "Dolu, fırtına, don").</summary>
    public string? Coverage { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string? Note { get; set; }
}

/// <summary>Telefon/tarayıcı bildirim aboneliği (Web Push). Bir kullanıcının birden çok cihazı olabilir.</summary>
public class PushDevice : BaseEntity
{
    public int UserId { get; set; }
    public User? User { get; set; }
    public string Endpoint { get; set; } = "";
    public string P256dh { get; set; } = "";
    public string Auth { get; set; } = "";
    public string? UserAgent { get; set; }
    public DateTime? LastSuccessAt { get; set; }
}

/// <summary>Gönderilen hatırlatma bildirimleri: aynı hatırlatma ikinci kez gönderilmez.</summary>
public class NotificationLog : BaseEntity
{
    public int UserId { get; set; }
    public string Key { get; set; } = "";
}

/// <summary>Uygulama ayarı (ör. Web Push VAPID anahtarları ilk açılışta üretilip burada saklanır).</summary>
public class SystemSetting : BaseEntity
{
    public string Key { get; set; } = "";
    public string Value { get; set; } = "";
}

/// <summary>Destek/hibe uygunluk modülü için çiftçinin beyanı (boş = bilinmiyor).
/// Modül ayrı kalsın diye kullanıcı tablosuna eklenmez, kendi tablosunda tutulur (kullanıcı başına en çok bir satır).</summary>
public class FarmProfile : BaseEntity, IAuditable
{
    public int UserId { get; set; }
    public User? User { get; set; }
    /// <summary>Doğum yılı (genç çiftçi gibi yaş şartlı destekler için).</summary>
    public int? BirthYear { get; set; }
    /// <summary>Çiftçi Kayıt Sistemi (ÇKS) kaydı var mı?</summary>
    public bool? CksRegistered { get; set; }
}
