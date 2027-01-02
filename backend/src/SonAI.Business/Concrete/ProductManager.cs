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
public class ProductManager(IProductDal productDal, IPrescriptionDal prescriptionDal, IStockItemDal stockDal, IActiveIngredientDal ingredientDal, ICurrentUser current) : IProductService
{
    public static ProductDto Map(Product p, int usage = 0) => new(p.Id, p.Name, p.Type, p.Category, p.Manufacturer, p.Unit, p.IsActive,
        p.ActiveIngredient, p.ModeOfActionGroup, p.NitrogenPercent, p.PhosphorusPercent, p.PotassiumPercent, p.Crop, p.Variety,
        p.Registrations.OrderBy(r => r.Crop).ThenBy(r => r.Target)
            .Select(r => new RegistrationDto(r.Id, r.Crop, r.Target, r.MinDosePerDecare, r.MaxDosePerDecare, r.PhiDays)).ToList(), usage,
        p.Origin, p.PhysicalForm, p.DosageNotes,
        p.Ingredients.OrderByDescending(i => i.Amount)
            .Select(i => new ProductIngredientDto(i.ActiveIngredientId, i.ActiveIngredient?.Name ?? "", i.ActiveIngredient?.ModeOfActionGroup, i.Amount, i.Unit)).ToList());

    private IQueryable<Product> Full() => productDal.Query().Include(p => p.Registrations).Include(p => p.Ingredients).ThenInclude(i => i.ActiveIngredient).AsSplitQuery();

    public async Task<IDataResult<List<ProductDto>>> GetListAsync(ProductType? type, bool includeInactive)
    {
        var q = Full();
        if (type is ProductType t) q = q.Where(p => p.Type == t);
        if (!includeInactive) q = q.Where(p => p.IsActive);
        var list = await q.OrderBy(p => p.Type).ThenBy(p => p.Name).ToListAsync();
        var usage = await prescriptionDal.Query().SelectMany(p => p.Items).GroupBy(i => i.ProductId).Select(g => new { g.Key, C = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.C);
        return new SuccessDataResult<List<ProductDto>>(list.Select(p => Map(p, usage.GetValueOrDefault(p.Id))).ToList());
    }

    public async Task<IDataResult<ProductDto>> GetByIdAsync(int id)
    {
        var p = await Full().FirstOrDefaultAsync(x => x.Id == id);
        return p == null ? new ErrorDataResult<ProductDto>(Messages.NotFound) : new SuccessDataResult<ProductDto>(Map(p));
    }

    public async Task<IDataResult<ProductDto>> AddAsync(ProductUpsertDto dto)
    {
        if (!current.IsEngineer) return new ErrorDataResult<ProductDto>(Messages.Forbidden);
        var err = await Validate(dto, null);
        if (err != null) return new ErrorDataResult<ProductDto>(err);
        var p = new Product();
        await Apply(p, dto);
        await productDal.AddAsync(p);
        return new SuccessDataResult<ProductDto>(Map((await Full().FirstAsync(x => x.Id == p.Id))), "Ürün kataloğa eklendi.");
    }

    public async Task<IDataResult<ProductDto>> UpdateAsync(int id, ProductUpsertDto dto)
    {
        if (!current.IsEngineer) return new ErrorDataResult<ProductDto>(Messages.Forbidden);
        var err = await Validate(dto, id);
        if (err != null) return new ErrorDataResult<ProductDto>(err);
        var p = await Full().FirstOrDefaultAsync(x => x.Id == id);
        if (p == null) return new ErrorDataResult<ProductDto>(Messages.NotFound);
        await Apply(p, dto);
        await productDal.UpdateAsync(p);
        return new SuccessDataResult<ProductDto>(Map(await Full().FirstAsync(x => x.Id == id)), "Ürün güncellendi.");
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

    public static readonly string[] Origins = { "Organik", "Kimyasal", "Organomineral" };
    public static readonly string[] Forms = { "Katı", "Sıvı" };
    public static readonly string[] IngredientUnits = { "g/L", "g/kg", "%" };

    private async Task<string?> Validate(ProductUpsertDto d, int? id)
    {
        if (string.IsNullOrWhiteSpace(d.Name)) return "Ürün adı zorunludur.";
        if (d.Name.Trim().Length > 150) return "Ürün adı en fazla 150 karakter olabilir.";
        if (string.IsNullOrWhiteSpace(d.Unit)) return "Birim zorunludur.";
        var name = d.Name.Trim().ToLower();
        if (await productDal.Query().AnyAsync(p => p.Id != (id ?? 0) && p.Type == d.Type && p.Name.ToLower() == name)) return "Bu adla kayıtlı bir ürün zaten var.";
        if (d.Type == ProductType.Ilac)
        {
            var ing = d.Ingredients ?? new();
            if (ing.Count == 0) return "İlaç için en az bir etken madde ekleyin.";
            if (ing.Select(i => i.ActiveIngredientId).Distinct().Count() != ing.Count) return "Aynı etken madde iki kez eklenemez.";
            if (ing.Any(i => i.Amount <= 0)) return "Etken madde oranı 0'dan büyük olmalıdır.";
            if (ing.Any(i => !IngredientUnits.Contains(i.Unit))) return "Etken madde birimi g/L, g/kg veya % olmalıdır.";
            if (ing.Any(i => i.Unit == "%" && i.Amount > 100)) return "Yüzde oranı 100'ü geçemez.";
            var ids = ing.Select(i => i.ActiveIngredientId).ToList();
            if (await ingredientDal.CountAsync(a => ids.Contains(a.Id)) != ids.Count) return "Etken madde kütüphanede bulunamadı.";
        }
        if (d.Type == ProductType.Gubre)
        {
            if (string.IsNullOrWhiteSpace(d.Origin) || !Origins.Contains(d.Origin)) return "Gübre tipi (Organik, Kimyasal, Organomineral) seçiniz.";
            if (string.IsNullOrWhiteSpace(d.PhysicalForm) || !Forms.Contains(d.PhysicalForm)) return "Gübre formu (Katı, Sıvı) seçiniz.";
            if (new[] { d.NitrogenPercent, d.PhosphorusPercent, d.PotassiumPercent }.Any(x => x is < 0)) return "NPK değerleri negatif olamaz.";
        }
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

    private async Task Apply(Product p, ProductUpsertDto d)
    {
        p.Name = d.Name.Trim(); p.Type = d.Type; p.Category = d.Category; p.Manufacturer = d.Manufacturer; p.Unit = d.Unit; p.IsActive = d.IsActive;
        var ilac = d.Type == ProductType.Ilac; var gubre = d.Type == ProductType.Gubre; var tohum = d.Type == ProductType.Tohum;
        p.Ingredients.Clear();
        p.ActiveIngredient = null; p.ModeOfActionGroup = null;
        if (ilac)
        {
            var ids = d.Ingredients!.Select(i => i.ActiveIngredientId).ToList();
            var lib = await ingredientDal.Query().Where(a => ids.Contains(a.Id)).ToListAsync();
            var ordered = d.Ingredients!.OrderByDescending(i => i.Amount).ToList();
            p.Ingredients.AddRange(ordered.Select(i => new ProductIngredient { ActiveIngredientId = i.ActiveIngredientId, Amount = i.Amount, Unit = i.Unit }));
            p.ActiveIngredient = string.Join(" + ", ordered.Select(i => lib.First(a => a.Id == i.ActiveIngredientId).Name));
            var groups = ordered.Select(i => lib.First(a => a.Id == i.ActiveIngredientId).ModeOfActionGroup).Where(g => !string.IsNullOrWhiteSpace(g)).Distinct().ToList();
            p.ModeOfActionGroup = groups.Count == 0 ? null : string.Join(" + ", groups);
        }
        p.Origin = gubre ? d.Origin : null; p.PhysicalForm = gubre ? d.PhysicalForm : null; p.DosageNotes = string.IsNullOrWhiteSpace(d.DosageNotes) ? null : d.DosageNotes.Trim();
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

/// <summary>Etken madde kütüphanesi. Yönetim mühendiste; kullanılan etken madde silinemez.</summary>
public class ActiveIngredientManager(IActiveIngredientDal dal, IProductDal productDal, ICurrentUser current) : IActiveIngredientService
{
    public async Task<IDataResult<List<ActiveIngredientDto>>> GetListAsync()
    {
        var usage = await productDal.Query().SelectMany(p => p.Ingredients).GroupBy(i => i.ActiveIngredientId).Select(g => new { g.Key, C = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.C);
        var list = await dal.Query().OrderBy(a => a.Name).ToListAsync();
        return new SuccessDataResult<List<ActiveIngredientDto>>(list.Select(a => Map(a, usage.GetValueOrDefault(a.Id))).ToList());
    }

    private static ActiveIngredientDto Map(ActiveIngredient a, int count) => new(a.Id, a.Name, a.ModeOfActionGroup, a.ChemicalGroup, a.Note, count);

    public async Task<IDataResult<ActiveIngredientDto>> AddAsync(ActiveIngredientUpsertDto dto)
    {
        var err = await Check(dto, null);
        if (err != null) return new ErrorDataResult<ActiveIngredientDto>(err);
        var a = new ActiveIngredient();
        Apply(a, dto);
        await dal.AddAsync(a);
        return new SuccessDataResult<ActiveIngredientDto>(Map(a, 0), "Etken madde eklendi.");
    }

    public async Task<IDataResult<ActiveIngredientDto>> UpdateAsync(int id, ActiveIngredientUpsertDto dto)
    {
        var err = await Check(dto, id);
        if (err != null) return new ErrorDataResult<ActiveIngredientDto>(err);
        var a = await dal.GetAsync(x => x.Id == id);
        if (a == null) return new ErrorDataResult<ActiveIngredientDto>(Messages.NotFound);
        Apply(a, dto);
        await dal.UpdateAsync(a);
        // Ürünlerdeki türetilmiş etken madde/etki grubu metinlerini güncelle
        var products = await productDal.Query().Include(p => p.Ingredients).ThenInclude(i => i.ActiveIngredient).Where(p => p.Ingredients.Any(i => i.ActiveIngredientId == id)).ToListAsync();
        foreach (var p in products)
        {
            var ordered = p.Ingredients.OrderByDescending(i => i.Amount).ToList();
            p.ActiveIngredient = string.Join(" + ", ordered.Select(i => i.ActiveIngredient!.Name));
            var groups = ordered.Select(i => i.ActiveIngredient!.ModeOfActionGroup).Where(g => !string.IsNullOrWhiteSpace(g)).Distinct().ToList();
            p.ModeOfActionGroup = groups.Count == 0 ? null : string.Join(" + ", groups);
        }
        if (products.Count > 0) await productDal.UpdateAsync(products[0]);
        return new SuccessDataResult<ActiveIngredientDto>(Map(a, products.Count), "Etken madde güncellendi.");
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        if (!current.IsEngineer) return new ErrorResult(Messages.Forbidden);
        var a = await dal.GetAsync(x => x.Id == id);
        if (a == null) return new ErrorResult(Messages.NotFound);
        var used = await productDal.Query().Where(p => p.Ingredients.Any(i => i.ActiveIngredientId == id)).Select(p => p.Name).ToListAsync();
        if (used.Count > 0) return new ErrorResult($"Bu etken madde {used.Count} ilaçta kullanılıyor ({string.Join(", ", used.Take(3))}). Önce ilaçlardan çıkarın.");
        await dal.DeleteAsync(a);
        return new SuccessResult("Etken madde silindi.");
    }

    private async Task<string?> Check(ActiveIngredientUpsertDto d, int? id)
    {
        if (!current.IsEngineer) return Messages.Forbidden;
        if (string.IsNullOrWhiteSpace(d.Name)) return "Etken madde adı zorunludur.";
        if (d.Name.Trim().Length > 120) return "Etken madde adı en fazla 120 karakter olabilir.";
        var name = d.Name.Trim().ToLower();
        if (await dal.Query().AnyAsync(a => a.Id != (id ?? 0) && a.Name.ToLower() == name)) return "Bu etken madde zaten kayıtlı.";
        return null;
    }

    private static void Apply(ActiveIngredient a, ActiveIngredientUpsertDto d)
    {
        a.Name = d.Name.Trim();
        a.ModeOfActionGroup = string.IsNullOrWhiteSpace(d.ModeOfActionGroup) ? null : d.ModeOfActionGroup.Trim().ToUpperInvariant();
        a.ChemicalGroup = string.IsNullOrWhiteSpace(d.ChemicalGroup) ? null : d.ChemicalGroup.Trim();
        a.Note = string.IsNullOrWhiteSpace(d.Note) ? null : d.Note.Trim();
    }
}
