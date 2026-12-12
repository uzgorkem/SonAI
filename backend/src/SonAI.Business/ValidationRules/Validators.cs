using FluentValidation;
using SonAI.Entities.DTOs;

namespace SonAI.Business.ValidationRules;

public class FieldUpsertValidator : AbstractValidator<FieldUpsertDto>
{
    public FieldUpsertValidator()
    {
        RuleFor(x => x.Name).NotEmpty().WithMessage("Arazi adı zorunludur.").MaximumLength(120);
        RuleFor(x => x.Crop).NotEmpty().WithMessage("Ekili ürün seçiniz.");
        RuleFor(x => x.AreaDecare).GreaterThan(0).WithMessage("Alan 0'dan büyük olmalıdır.");
        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90).WithMessage("Geçersiz enlem.");
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180).WithMessage("Geçersiz boylam.");
    }
}

public class ActivityCreateValidator : AbstractValidator<ActivityCreateDto>
{
    public ActivityCreateValidator()
    {
        RuleFor(x => x.Date).LessThanOrEqualTo(DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1))).WithMessage("İleri tarihli uygulama kaydedilemez.");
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
