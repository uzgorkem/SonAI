namespace SonAI.Entities.Enums;

/// <summary>Admin: Sistem Yöneticisi. Kayıt ekranından açılamaz; forum kategorilerini ve moderasyonu yönetir.</summary>
public enum UserRole { Farmer, Engineer, Admin }
public enum IrrigationType { Kuru, Damla, Yagmurlama, Salma, Pivot }
public enum ActivityType { Gubreleme, Ilaclama, Sulama, Capalama, Budama, Hasat, Ekim, Diger, ToprakIsleme }
/// <summary>Mühendisin uygulama kaydına verdiği durum.</summary>
public enum ActivityReview { Goruldu, Onaylandi }
public enum AlertSeverity { Bilgi, Uyari, Kritik }
public enum ThreatKind { Hastalik, Zararli }
public enum QuestionStatus { Bekliyor, Yanitlandi }
public enum ProductType { Ilac, Gubre, Tohum }
public enum PrescriptionStatus { Taslak, Onaylandi, KismenUygulandi, Tamamlandi, SuresiDoldu, IptalEdildi }
public enum IssueLevel { Hata, Uyari, Bilgi }
/// <summary>Mesaja eklenebilen kayıt türü.</summary>
public enum ChatRefType { Arazi, Recete, Teshis }
/// <summary>Çiftçinin mühendise takip isteği.</summary>
public enum FollowStatus { Bekliyor, Onaylandi, Reddedildi }

/// <summary>Destek programı türü: Bakanlık desteği, hibe ya da tarım sigortası (TARSİM).</summary>
public enum SupportKind { Destek, Hibe, Sigorta }
/// <summary>Uygunluk sonucu.</summary>
public enum EligibilityStatus { Uygun, BilgiEksik, UygunDegil }
