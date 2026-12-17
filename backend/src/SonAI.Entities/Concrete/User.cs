using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.Concrete;

public class User : BaseEntity
{
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    /// <summary>Ad + soyad. Kayıt ve güncellemede otomatik doldurulur (listeleme ve token için).</summary>
    public string FullName { get; set; } = "";
    /// <summary>Opsiyonel. Çiftçi telefonla kayıt olur.</summary>
    public string? Email { get; set; }
    public string PasswordHash { get; set; } = "";
    public UserRole Role { get; set; }
    /// <summary>Sadece rakam, 05XXXXXXXXX biçiminde. Giriş kimliği olarak da kullanılır.</summary>
    public string? Phone { get; set; }

    // Ziraat mühendisi
    public string? CompanyName { get; set; }
    /// <summary>T.C. kimlik no (11 hane, algoritma ile doğrulanır). Kişisel veri: API'de maskeli döner.</summary>
    public string? NationalId { get; set; }
    /// <summary>Diploma dosyasının herkese açık olmayan depodaki yolu.</summary>
    public string? DiplomaPath { get; set; }
    public string? DiplomaFileName { get; set; }
    public string? Village { get; set; }
    public string? District { get; set; }
    public string City { get; set; } = "Ankara";
    /// <summary>Arayüz dili: tr, en veya de.</summary>
    public string Language { get; set; } = "tr";
    // Destek/hibe uygunluk kontrolü için çiftçinin beyanı (boş = bilinmiyor).
    /// <summary>Doğum yılı (genç çiftçi gibi yaş şartlı destekler için).</summary>
    public int? BirthYear { get; set; }
    /// <summary>Çiftçi Kayıt Sistemi (ÇKS) kaydı var mı?</summary>
    public bool? CksRegistered { get; set; }
    public List<Field> Fields { get; set; } = new();
}
