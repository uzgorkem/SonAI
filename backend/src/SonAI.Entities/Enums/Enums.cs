namespace SonAI.Entities.Enums;

public enum UserRole { Farmer, Engineer }
public enum IrrigationType { Kuru, Damla, Yagmurlama, Salma, Pivot }
public enum ActivityType { Gubreleme, Ilaclama, Sulama, Capalama, Budama, Hasat, Ekim, Diger }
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
