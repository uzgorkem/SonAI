using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Concrete;

/// <summary>Girdi kataloğu (ilaç, gübre, tohum). Ekleme/düzenleme/silme sadece mühendis.</summary>
public class ProductManager(IProductDal productDal, IPrescriptionDal prescriptionDal, IStockItemDal stockDal, ICurrentUser current) : IProductService
{
    public static ProductDto Map(Product p, int usage = 0) => new(p.Id, p.Name, p.Type, p.Category, p.Manufacturer, p.Unit, p.IsActive,
        p.ActiveIngredient, p.ModeOfActionGroup, p.NitrogenPercent, p.PhosphorusPercent, p.PotassiumPercent, p.Crop, p.Variety,
        p.Registrations.OrderBy(r => r.Crop).ThenBy(r => r.Target)
            .Select(r => new RegistrationDto(r.Id, r.Crop, r.Target, r.MinDosePerDecare, r.MaxDosePerDecare, r.PhiDays)).ToList(), usage);

    public async Task<IDataResult<List<ProductDto>>> GetListAsync(ProductType? type, bool includeInactive)
    {
        var q = productDal.Query().Include(p => p.Registrations).AsQueryable();
        if (type is ProductType t) q = q.Where(p => p.Type == t);
        if (!includeInactive) q = q.Where(p => p.IsActive);
        var list = await q.OrderBy(p => p.Type).ThenBy(p => p.Name).ToListAsync();
        var usage = await prescriptionDal.Query().SelectMany(p => p.Items).GroupBy(i => i.ProductId).Select(g => new { g.Key, C = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.C);
        return new SuccessDataResult<List<ProductDto>>(list.Select(p => Map(p, usage.GetValueOrDefault(p.Id))).ToList());
    }

    public async Task<IDataResult<ProductDto>> GetByIdAsync(int id)
    {
        var p = await productDal.GetAsync(x => x.Id == id, x => x.Registrations);
        return p == null ? new ErrorDataResult<ProductDto>(Messages.NotFound) : new SuccessDataResult<ProductDto>(Map(p));
    }

    public async Task<IDataResult<ProductDto>> AddAsync(ProductUpsertDto dto)
    {
        if (!current.IsEngineer) return new ErrorDataResult<ProductDto>(Messages.Forbidden);
        var err = Validate(dto);
        if (err != null) return new ErrorDataResult<ProductDto>(err);
        var p = new Product();
        Apply(p, dto);
        await productDal.AddAsync(p);
        return new SuccessDataResult<ProductDto>(Map(p), "Ürün kataloğa eklendi.");
    }

    public async Task<IDataResult<ProductDto>> UpdateAsync(int id, ProductUpsertDto dto)
    {
        if (!current.IsEngineer) return new ErrorDataResult<ProductDto>(Messages.Forbidden);
        var err = Validate(dto);
        if (err != null) return new ErrorDataResult<ProductDto>(err);
        var p = await productDal.GetAsync(x => x.Id == id, x => x.Registrations);
        if (p == null) return new ErrorDataResult<ProductDto>(Messages.NotFound);
        Apply(p, dto);
        await productDal.UpdateAsync(p);
        return new SuccessDataResult<ProductDto>(Map(p), "Ürün güncellendi.");
    }

    /// <summary>Reçetede veya stokta kullanılan ürün silinmez, pasife alınır (geçmiş kayıtlar bozulmasın).</summary>
    public async Task<IResult> DeleteAsync(int id)
    {
        if (!current.IsEngineer) return new ErrorResult(Messages.Forbidden);
        var p = await productDal.GetAsync(x => x.Id == id);
        if (p == null) return new ErrorResult(Messages.NotFound);
        var used = await prescriptionDal.Query().AnyAsync(r => r.Items.Any(i => i.ProductId == id)) || await stockDal.CountAsync(s => s.ProductId == id) > 0;
        if (used)
        {
            p.IsActive = false;
            await productDal.UpdateAsync(p);
            return new SuccessResult("Ürün reçete/stok kayıtlarında kullanıldığı için silinmedi, pasife alındı.");
        }
        await productDal.DeleteAsync(p);
        return new SuccessResult("Ürün silindi.");
    }

    private static string? Validate(ProductUpsertDto d)
    {
        if (string.IsNullOrWhiteSpace(d.Name)) return "Ürün adı zorunludur.";
        if (string.IsNullOrWhiteSpace(d.Unit)) return "Birim zorunludur.";
        if (d.Type == ProductType.Ilac && string.IsNullOrWhiteSpace(d.ActiveIngredient)) return "İlaç için etken madde zorunludur.";
        if (d.Type == ProductType.Gubre && (d.NitrogenPercent ?? 0) + (d.PhosphorusPercent ?? 0) + (d.PotassiumPercent ?? 0) > 100) return "N + P + K toplamı %100'ü geçemez.";
        if (d.Type == ProductType.Tohum && string.IsNullOrWhiteSpace(d.Crop)) return "Tohum için bitki seçiniz.";
        foreach (var r in d.Registrations)
        {
            if (string.IsNullOrWhiteSpace(r.Crop)) return "Ruhsat/kullanım satırında bitki boş olamaz.";
            if (d.Type == ProductType.Ilac && string.IsNullOrWhiteSpace(r.Target)) return "İlaç ruhsatında hedef (zararlı/hastalık/yabancı ot) zorunludur.";
            if (r.MinDosePerDecare < 0 || r.MaxDosePerDecare < r.MinDosePerDecare) return "Doz aralığı geçersiz.";
            if (r.PhiDays < 0) return "Hasat bekleme süresi negatif olamaz.";
        }
        return null;
    }

    private static void Apply(Product p, ProductUpsertDto d)
    {
        p.Name = d.Name.Trim(); p.Type = d.Type; p.Category = d.Category; p.Manufacturer = d.Manufacturer; p.Unit = d.Unit; p.IsActive = d.IsActive;
        var ilac = d.Type == ProductType.Ilac; var gubre = d.Type == ProductType.Gubre; var tohum = d.Type == ProductType.Tohum;
        p.ActiveIngredient = ilac ? d.ActiveIngredient : null; p.ModeOfActionGroup = ilac ? d.ModeOfActionGroup : null;
        p.NitrogenPercent = gubre ? d.NitrogenPercent : null; p.PhosphorusPercent = gubre ? d.PhosphorusPercent : null; p.PotassiumPercent = gubre ? d.PotassiumPercent : null;
        p.Crop = tohum ? d.Crop : null; p.Variety = tohum ? d.Variety : null;
        p.Registrations.Clear();
        p.Registrations.AddRange(d.Registrations.Select(r => new ProductRegistration
        {
            Crop = r.Crop, Target = string.IsNullOrWhiteSpace(r.Target) ? null : r.Target.Trim(),
            MinDosePerDecare = r.MinDosePerDecare, MaxDosePerDecare = r.MaxDosePerDecare, PhiDays = ilac ? r.PhiDays : 0
        }));
    }
}
