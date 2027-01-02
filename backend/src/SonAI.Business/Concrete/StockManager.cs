using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Concrete;

/// <summary>Çiftçi deposu. Çiftçi kendi stoğunu, mühendis tüm çiftçilerinkini görür ve girebilir.</summary>
public class StockManager(IStockItemDal stockDal, IProductDal productDal, ICurrentUser current, IFarmerAccessService access) : IStockService
{
    public const int ExpiresSoonDays = 30;

    public static StockDto Map(StockItem s)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        return new StockDto(s.Id, s.UserId, s.User?.FullName ?? "", s.ProductId, s.Product?.Name ?? "", s.Product!.Type, s.Product.Unit, s.BatchNo,
            s.Quantity, s.ExpiryDate, s.ExpiryDate < today, s.ExpiryDate >= today && s.ExpiryDate <= today.AddDays(ExpiresSoonDays));
    }

    private IQueryable<StockItem> Visible() => stockDal.Query().Include(s => s.Product).Include(s => s.User)
        .Where(s => s.UserId == current.Id || access.LinkedFarmerIds().Contains(s.UserId));

    public async Task<IDataResult<List<StockDto>>> GetListAsync(int? userId)
    {
        var q = Visible();
        if (userId is int u) q = q.Where(s => s.UserId == u);
        var list = await q.OrderBy(s => s.User!.FullName).ThenBy(s => s.Product!.Name).ThenBy(s => s.ExpiryDate).ToListAsync();
        return new SuccessDataResult<List<StockDto>>(list.Select(Map).ToList());
    }

    public async Task<IDataResult<StockDto>> AddAsync(StockCreateDto dto)
    {
        if (dto.Quantity <= 0) return new ErrorDataResult<StockDto>("Miktar 0'dan büyük olmalıdır.");
        if (await productDal.CountAsync(p => p.Id == dto.ProductId && p.IsActive) == 0) return new ErrorDataResult<StockDto>("Ürün katalogda bulunamadı.");
        var owner = current.IsEngineer && dto.UserId is int u ? u : current.Id;
        if (!await access.CanSeeAsync(owner)) return new ErrorDataResult<StockDto>("Bu çiftçiyle onaylı bağlantınız yok.");
        var s = await stockDal.AddAsync(new StockItem { UserId = owner, ProductId = dto.ProductId, BatchNo = dto.BatchNo, Quantity = dto.Quantity, ExpiryDate = dto.ExpiryDate });
        return new SuccessDataResult<StockDto>(Map(await Visible().FirstAsync(x => x.Id == s.Id)), "Stok eklendi.");
    }

    public async Task<IDataResult<StockDto>> UpdateQuantityAsync(int id, decimal quantity)
    {
        if (quantity < 0) return new ErrorDataResult<StockDto>("Miktar negatif olamaz.");
        var s = await Visible().FirstOrDefaultAsync(x => x.Id == id);
        if (s == null) return new ErrorDataResult<StockDto>(Messages.NotFound);
        s.Quantity = quantity;
        await stockDal.UpdateAsync(s);
        return new SuccessDataResult<StockDto>(Map(s), "Stok güncellendi.");
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        var s = await Visible().FirstOrDefaultAsync(x => x.Id == id);
        if (s == null) return new ErrorResult(Messages.NotFound);
        await stockDal.DeleteAsync(s);
        return new SuccessResult("Stok kaydı silindi.");
    }
}

public class TemplateManager(IPrescriptionTemplateDal templateDal, IPrescriptionDal prescriptionDal, ICurrentUser current) : ITemplateService
{
    private static TemplateDto Map(PrescriptionTemplate t) => new(t.Id, t.Name, t.Crop, t.Target, t.ValidDays, t.Note,
        t.Items.Select(i => new TemplateItemDto(i.ProductId, i.Product?.Name ?? "", i.Product?.Unit ?? "", i.DosePerDecare)).ToList());

    private IQueryable<PrescriptionTemplate> All() => templateDal.Query().Include(t => t.Items).ThenInclude(i => i.Product);

    public async Task<IDataResult<List<TemplateDto>>> GetListAsync(string? crop)
    {
        var q = All();
        if (!string.IsNullOrWhiteSpace(crop)) q = q.Where(t => t.Crop == crop);
        return new SuccessDataResult<List<TemplateDto>>((await q.OrderBy(t => t.Crop).ThenBy(t => t.Name).ToListAsync()).Select(Map).ToList());
    }

    public async Task<IDataResult<TemplateDto>> CreateAsync(TemplateCreateDto dto)
    {
        if (!current.IsEngineer) return new ErrorDataResult<TemplateDto>(Messages.Forbidden);
        if (string.IsNullOrWhiteSpace(dto.Name) || dto.Items.Count == 0) return new ErrorDataResult<TemplateDto>("Şablon adı ve en az bir ürün gerekli.");
        var t = await templateDal.AddAsync(new PrescriptionTemplate
        {
            Name = dto.Name.Trim(), Crop = dto.Crop, Target = dto.Target, ValidDays = dto.ValidDays <= 0 ? 14 : dto.ValidDays, Note = dto.Note, CreatedById = current.Id,
            Items = dto.Items.Select(i => new PrescriptionTemplateItem { ProductId = i.ProductId, DosePerDecare = i.DosePerDecare }).ToList()
        });
        return new SuccessDataResult<TemplateDto>(Map(await All().FirstAsync(x => x.Id == t.Id)), "Şablon kaydedildi.");
    }

    public async Task<IDataResult<TemplateDto>> CreateFromPrescriptionAsync(int prescriptionId, string name)
    {
        var p = await prescriptionDal.GetAsync(x => x.Id == prescriptionId, x => x.Items);
        if (p == null) return new ErrorDataResult<TemplateDto>(Messages.NotFound);
        return await CreateAsync(new TemplateCreateDto(name, p.Crop, p.Target, p.ValidUntil.DayNumber - p.ValidFrom.DayNumber, p.Note,
            p.Items.Select(i => new PrescriptionItemInput(i.ProductId, i.DosePerDecare)).ToList()));
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        if (!current.IsEngineer) return new ErrorResult(Messages.Forbidden);
        var t = await templateDal.GetAsync(x => x.Id == id);
        if (t == null) return new ErrorResult(Messages.NotFound);
        await templateDal.DeleteAsync(t);
        return new SuccessResult("Şablon silindi.");
    }
}

public class AuditManager(IAuditLogDal auditDal) : IAuditService
{
    public async Task<IDataResult<List<AuditLogDto>>> GetListAsync(string? entity, int? entityId, int take)
    {
        var q = auditDal.Query();
        if (!string.IsNullOrWhiteSpace(entity)) q = q.Where(a => a.EntityName == entity);
        if (entityId is int id) q = q.Where(a => a.EntityId == id);
        var list = await q.OrderByDescending(a => a.CreatedAt).ThenByDescending(a => a.Id).Take(Math.Clamp(take, 1, 500)).ToListAsync();
        return new SuccessDataResult<List<AuditLogDto>>(list.Select(a => new AuditLogDto(a.Id, a.EntityName, a.EntityId, a.Action, a.UserName, a.CreatedAt, a.Changes)).ToList());
    }
}
