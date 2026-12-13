using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.Concrete;

/// <summary>Girdi kataloğu: ilaç, gübre, tohum. Arayüzden eklenip düzenlenebilir.
/// Demo verisi gerçek Bakanlık ruhsat verisi değildir.</summary>
public class Product : BaseEntity, IAuditable
{
    public string Name { get; set; } = "";
    public ProductType Type { get; set; }
    /// <summary>Alt tür: ilaç için Insektisit/Fungisit/Herbisit..., gübre için Azotlu/Kompoze..., tohum için Sertifikalı/Hibrit...</summary>
    public string? Category { get; set; }
    public string? Manufacturer { get; set; }
    /// <summary>Doz birimi (dekara): ml, g, kg, adet.</summary>
    public string Unit { get; set; } = "ml";
    public bool IsActive { get; set; } = true;

    // İlaç
    /// <summary>Etken madde adları ("A + B"). Ingredients listesinden otomatik türetilir (liste ve rapor için).</summary>
    public string? ActiveIngredient { get; set; }
    /// <summary>Etki grupları ("FRAC 11 + FRAC 3"). Ingredients listesinden türetilir; direnç rotasyonu kontrolünde kullanılır.</summary>
    public string? ModeOfActionGroup { get; set; }
    public List<ProductIngredient> Ingredients { get; set; } = new();

    // Gübre
    /// <summary>Kaynak: Organik, Kimyasal (mineral), Organomineral.</summary>
    public string? Origin { get; set; }
    /// <summary>Fiziksel form: Katı (granül/toz), Sıvı.</summary>
    public string? PhysicalForm { get; set; }
    /// <summary>Uygulama dozajı notları (serbest metin).</summary>
    public string? DosageNotes { get; set; }
    public decimal? NitrogenPercent { get; set; }
    public decimal? PhosphorusPercent { get; set; }
    public decimal? PotassiumPercent { get; set; }

    // Tohum
    public string? Crop { get; set; }
    public string? Variety { get; set; }

    /// <summary>Kullanım izinleri. İlaçta ruhsat (bitki + hedef + doz + PHI), gübre/tohumda önerilen bitki ve doz aralığı.</summary>
    public List<ProductRegistration> Registrations { get; set; } = new();
}

/// <summary>Etken madde kütüphanesi (mühendis yönetir).</summary>
public class ActiveIngredient : BaseEntity, IAuditable
{
    public string Name { get; set; } = "";
    /// <summary>IRAC / FRAC / HRAC grubu.</summary>
    public string? ModeOfActionGroup { get; set; }
    public string? ChemicalGroup { get; set; }
    public string? Note { get; set; }
}

/// <summary>İlaç – etken madde ilişkisi ve oranı (ör. 250 g/L).</summary>
public class ProductIngredient : BaseEntity
{
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public int ActiveIngredientId { get; set; }
    public ActiveIngredient? ActiveIngredient { get; set; }
    public decimal Amount { get; set; }
    /// <summary>g/L, g/kg, %.</summary>
    public string Unit { get; set; } = "g/L";
}

/// <summary>Ruhsat / kullanım: ürün + bitki + hedef için izinli doz aralığı ve hasat bekleme süresi (PHI).
/// Gübre ve tohumda Target boş olabilir, PHI 0'dır.</summary>
public class ProductRegistration : BaseEntity
{
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public string Crop { get; set; } = "";
    public string? Target { get; set; }
    public decimal MinDosePerDecare { get; set; }
    public decimal MaxDosePerDecare { get; set; }
    public int PhiDays { get; set; }
}

/// <summary>Çiftçi deposundaki girdi stoğu (parti bazlı).</summary>
public class StockItem : BaseEntity, IAuditable
{
    public int UserId { get; set; }
    public User? User { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public string? BatchNo { get; set; }
    public decimal Quantity { get; set; }
    public DateOnly ExpiryDate { get; set; }
}

public class Prescription : BaseEntity, IAuditable
{
    public int FieldId { get; set; }
    public Field? Field { get; set; }
    public string Crop { get; set; } = "";
    public string? Target { get; set; }
    public decimal AreaDecare { get; set; }
    public decimal AppliedAreaDecare { get; set; }
    public PrescriptionStatus Status { get; set; } = PrescriptionStatus.Taslak;
    public DateOnly ValidFrom { get; set; }
    public DateOnly ValidUntil { get; set; }
    public string? Note { get; set; }
    public int CreatedById { get; set; }
    public User? CreatedBy { get; set; }
    public int? ApprovedById { get; set; }
    public User? ApprovedBy { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public int? TemplateId { get; set; }
    public List<PrescriptionItem> Items { get; set; } = new();
    public List<PrescriptionApplication> Applications { get; set; } = new();
}

public class PrescriptionItem : BaseEntity
{
    public int PrescriptionId { get; set; }
    public Prescription? Prescription { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public decimal DosePerDecare { get; set; }
    public decimal TotalQuantity { get; set; }
    public decimal AppliedQuantity { get; set; }
}

/// <summary>Hazır reçete şablonu (benzer parseller / standart dönemler için).</summary>
public class PrescriptionTemplate : BaseEntity, IAuditable
{
    public string Name { get; set; } = "";
    public string Crop { get; set; } = "";
    public string? Target { get; set; }
    public int ValidDays { get; set; } = 14;
    public string? Note { get; set; }
    public int CreatedById { get; set; }
    public List<PrescriptionTemplateItem> Items { get; set; } = new();
}

public class PrescriptionTemplateItem : BaseEntity
{
    public int TemplateId { get; set; }
    public PrescriptionTemplate? Template { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public decimal DosePerDecare { get; set; }
}

/// <summary>Sahadan uygulama gerçekleşme bildirimi ve kanıtları.</summary>
public class PrescriptionApplication : BaseEntity, IAuditable
{
    public int PrescriptionId { get; set; }
    public Prescription? Prescription { get; set; }
    public int AppliedById { get; set; }
    public User? AppliedBy { get; set; }
    public DateTime AppliedAt { get; set; }
    public decimal AreaDecare { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public double? DistanceToFieldM { get; set; }
    public bool? GpsInsideField { get; set; }
    public string? PhotoUrl { get; set; }
    public double? WindKmh { get; set; }
    public double? TempC { get; set; }
    public double? RainMm { get; set; }
    public bool WeatherRisk { get; set; }
    public string? Note { get; set; }
    /// <summary>Otomatik kontrol sonuçları (JSON: seviye, kod, mesaj).</summary>
    public string FlagsJson { get; set; } = "[]";
    public List<ApplicationItem> Items { get; set; } = new();
}

public class ApplicationItem : BaseEntity
{
    public int ApplicationId { get; set; }
    public PrescriptionApplication? Application { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public decimal Quantity { get; set; }
    public decimal DosePerDecare { get; set; }
    public decimal PrescribedDosePerDecare { get; set; }
    public decimal DeviationPercent { get; set; }
}

/// <summary>Denetim izi: kim, ne zaman, neyi değiştirdi.</summary>
public class AuditLog : BaseEntity
{
    public string EntityName { get; set; } = "";
    public int EntityId { get; set; }
    public string Action { get; set; } = "";
    public int? UserId { get; set; }
    public string? UserName { get; set; }
    public string Changes { get; set; } = "{}";
}
