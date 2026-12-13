using SonAI.Entities.Enums;
using FluentValidation;
using SonAI.Entities.DTOs;

namespace SonAI.Business.ValidationRules;

public class FieldUpsertValidator : AbstractValidator<FieldUpsertDto>
{
    public FieldUpsertValidator()
    {
        RuleFor(x => x.Name).NotEmpty().WithMessage("Arazi adı zorunludur.").MaximumLength(120);
        RuleFor(x => x.AreaDecare).GreaterThan(0).When(x => x.Boundary == null).WithMessage("Alan 0'dan büyük olmalıdır.");
        RuleFor(x => x.Boundary).Must(b => SonAI.Core.Utilities.Geo.GeoUtil.IsValidRing(b)).When(x => x.Boundary != null)
            .WithMessage("Arazi sınırı en az 3 köşe noktasından oluşmalıdır.");
        RuleFor(x => x.Boundary).Must(b => b!.Count <= 200).When(x => x.Boundary != null).WithMessage("Arazi sınırı en fazla 200 köşe içerebilir.");
        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90).WithMessage("Geçersiz enlem.");
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180).WithMessage("Geçersiz boylam.");
    }
}

public class ActivityCreateValidator : AbstractValidator<ActivityCreateDto>
{
    public ActivityCreateValidator()
    {
        RuleFor(x => x.Date).LessThanOrEqualTo(DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1))).WithMessage("İleri tarihli uygulama kaydedilemez.");
        RuleFor(x => x.Type).IsInEnum().WithMessage("Uygulama türünü seçiniz.");
        RuleFor(x => x.Quantity).GreaterThan(0).When(x => x.Quantity != null).WithMessage("Miktar sıfırdan büyük olmalı.");
        RuleFor(x => x.Unit).MaximumLength(20).WithMessage("Birim çok uzun.");
        RuleFor(x => x.Product).MaximumLength(150).WithMessage("Ürün adı çok uzun.");
        RuleFor(x => x.Note).MaximumLength(1000).WithMessage("Not en fazla 1000 karakter olabilir.");
    }
}

public class QuestionCreateValidator : AbstractValidator<QuestionCreateDto>
{
    public QuestionCreateValidator()
    {
        RuleFor(x => x.Title).NotEmpty().WithMessage("Başlık zorunludur.").MaximumLength(150);
        RuleFor(x => x.Body).NotEmpty().WithMessage("Açıklama yazınız.");
    }
}

public class AlertCreateValidator : AbstractValidator<AlertCreateDto>
{
    public AlertCreateValidator()
    {
        RuleFor(x => x.Title).NotEmpty().WithMessage("Başlık zorunludur.");
        RuleFor(x => x.Message).NotEmpty().WithMessage("Mesaj zorunludur.");
    }
}

public class SeedlingCalcValidator : AbstractValidator<SeedlingCalcRequest>
{
    public SeedlingCalcValidator()
    {
        RuleFor(x => x.Area).GreaterThan(0).WithMessage("Alan 0'dan büyük olmalıdır.");
        RuleFor(x => x.AreaUnit).Must(u => u is "dekar" or "m2").WithMessage("Alan birimi 'dekar' veya 'm2' olmalıdır.");
        RuleFor(x => x.RowSpacingCm).GreaterThan(0).WithMessage("Sıra arası 0'dan büyük olmalıdır.");
        RuleFor(x => x.PlantSpacingCm).GreaterThan(0).WithMessage("Sıra üzeri 0'dan büyük olmalıdır.");
        RuleFor(x => x.WastePercent).InclusiveBetween(0, 100).WithMessage("Fire payı 0-100 arası olmalıdır.");
    }
}

public class RegisterValidator : AbstractValidator<RegisterDto>
{
    private const string NamePattern = @"^[\p{L}][\p{L}\s'.-]{1,59}$";

    public RegisterValidator()
    {
        RuleFor(x => x.Role).Must(r => r is UserRole.Farmer or UserRole.Engineer).WithMessage("Hesap türü seçiniz.");
        RuleFor(x => x.FirstName).NotEmpty().WithMessage("Ad zorunludur.").Matches(NamePattern).WithMessage("Ad sadece harflerden oluşmalıdır (2-60 karakter).");
        RuleFor(x => x.LastName).NotEmpty().WithMessage("Soyad zorunludur.").Matches(NamePattern).WithMessage("Soyad sadece harflerden oluşmalıdır (2-60 karakter).");
        RuleFor(x => x.Phone).NotEmpty().WithMessage("Telefon numarası zorunludur.")
            .Must(p => SonAI.Core.Utilities.Validation.PhoneNumber.Normalize(p) != null).WithMessage("Geçerli bir cep telefonu girin (05XX XXX XX XX).");
        RuleFor(x => x.Password).NotEmpty().WithMessage("Şifre zorunludur.").MinimumLength(8).WithMessage("Şifre en az 8 karakter olmalıdır.")
            .Must(p => p != null && p.Any(char.IsLetter) && p.Any(char.IsDigit)).WithMessage("Şifre en az bir harf ve bir rakam içermelidir.");
        RuleFor(x => x.Email).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email)).WithMessage("Geçerli bir e-posta girin.");
        When(x => x.Role == UserRole.Engineer, () =>
        {
            RuleFor(x => x.CompanyName).NotEmpty().WithMessage("Firma adı zorunludur.").MaximumLength(150);
            RuleFor(x => x.NationalId).NotEmpty().WithMessage("T.C. kimlik numarası zorunludur.")
                .Must(SonAI.Core.Utilities.Validation.TurkishId.IsValid).WithMessage("T.C. kimlik numarası geçersiz.");
        });
    }
}
