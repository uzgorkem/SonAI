using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Concrete;

/// <summary>Mahsul yönetimi. Çiftçi kendi arazilerindeki mahsulleri yönetir, mühendis görüntüler.
/// Arazinin güncel ürünü (Field.Crop, PlantingDate) en son ekilen mahsulden otomatik güncellenir.</summary>
public class FieldCropManager(IFieldCropDal cropDal, IFieldDal fieldDal, ICurrentUser current, IFarmerAccessService access) : IFieldCropService
{
    private IQueryable<FieldCrop> Visible() => cropDal.Query().Include(c => c.Field).ThenInclude(f => f!.User)
        .Where(c => c.Field!.UserId == current.Id || access.LinkedFarmerIds().Contains(c.Field!.UserId));

    private static FieldCropDto Map(FieldCrop c, int? currentId) => new(c.Id, c.FieldId, c.Field?.Name ?? "", c.Field?.User?.FullName ?? "", c.Name, c.Variety,
        c.PlantingDate, c.ExpectedHarvestDate, c.Note, c.Id == currentId);

    public async Task<IDataResult<List<FieldCropDto>>> GetListAsync(int? fieldId)
    {
        var q = Visible();
        if (fieldId is int f) q = q.Where(c => c.FieldId == f);
        var list = await q.OrderByDescending(c => c.PlantingDate).ThenByDescending(c => c.Id).ToListAsync();
        var currentIds = list.GroupBy(c => c.FieldId).ToDictionary(g => g.Key, g => g.First().Id);
        return new SuccessDataResult<List<FieldCropDto>>(list.Select(c => Map(c, currentIds[c.FieldId])).ToList());
    }

    public async Task<IDataResult<FieldCropDto>> AddAsync(FieldCropUpsertDto dto)
    {
        var (field, err) = await OwnField(dto.FieldId);
        if (err != null) return new ErrorDataResult<FieldCropDto>(err);
        err = Validate(dto);
        if (err != null) return new ErrorDataResult<FieldCropDto>(err);
        var c = new FieldCrop { FieldId = field!.Id };
        Apply(c, dto);
        await cropDal.AddAsync(c);
        await SyncField(field.Id);
        return await Reload(c.Id, "Mahsul eklendi.");
    }

    public async Task<IDataResult<FieldCropDto>> UpdateAsync(int id, FieldCropUpsertDto dto)
    {
        var c = await cropDal.GetAsync(x => x.Id == id, x => x.Field);
        if (c == null) return new ErrorDataResult<FieldCropDto>(Messages.NotFound);
        if (c.Field!.UserId != current.Id) return new ErrorDataResult<FieldCropDto>(Messages.Forbidden);
        var oldField = c.FieldId;
        Field? target = null;
        if (dto.FieldId != c.FieldId)
        {
            var (f, ferr) = await OwnField(dto.FieldId);
            if (ferr != null) return new ErrorDataResult<FieldCropDto>(ferr);
            target = f;
        }
        var err = Validate(dto);
        if (err != null) return new ErrorDataResult<FieldCropDto>(err);
        // Not: gezinme özelliğini null yapmak EF'de "yetim kayıt" silmesine yol açıyordu (mahsul düzenlenince siliniyordu).
        if (target != null) { c.Field = target; c.FieldId = target.Id; }
        Apply(c, dto);
        await cropDal.UpdateAsync(c);
        await SyncField(dto.FieldId);
        if (oldField != dto.FieldId) await SyncField(oldField);
        return await Reload(c.Id, "Mahsul güncellendi.");
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        var c = await cropDal.GetAsync(x => x.Id == id, x => x.Field);
        if (c == null) return new ErrorResult(Messages.NotFound);
        if (c.Field!.UserId != current.Id) return new ErrorResult(Messages.Forbidden);
        if (await cropDal.CountAsync(x => x.FieldId == c.FieldId) == 1) return new ErrorResult("Arazinin tek mahsul kaydı silinemez; yeni mahsul ekleyin veya bu kaydı düzenleyin.");
        await cropDal.DeleteAsync(c);
        await SyncField(c.FieldId);
        return new SuccessResult("Mahsul silindi.");
    }

    private async Task<(Field?, string?)> OwnField(int fieldId)
    {
        var f = await fieldDal.GetAsync(x => x.Id == fieldId);
        if (f == null) return (null, "Arazi bulunamadı.");
        return f.UserId != current.Id ? (null, Messages.Forbidden) : (f, null);
    }

    private static string? Validate(FieldCropUpsertDto d)
    {
        if (string.IsNullOrWhiteSpace(d.Name)) return "Mahsul adı zorunludur.";
        if (d.Name.Trim().Length > 60) return "Mahsul adı en fazla 60 karakter olabilir.";
        if (d.Variety?.Trim().Length > 80) return "Tür/çeşit en fazla 80 karakter olabilir.";
        if (d.PlantingDate == default) return "Ekim tarihi zorunludur.";
        if (d.PlantingDate > DateOnly.FromDateTime(DateTime.UtcNow).AddYears(1)) return "Ekim tarihi en fazla 1 yıl ilerisi olabilir.";
        if (d.ExpectedHarvestDate is DateOnly h && h <= d.PlantingDate) return "Tahmini hasat tarihi ekim tarihinden sonra olmalıdır.";
        return null;
    }

    private static void Apply(FieldCrop c, FieldCropUpsertDto d)
    {
        c.Name = d.Name.Trim(); c.Variety = string.IsNullOrWhiteSpace(d.Variety) ? null : d.Variety.Trim();
        c.PlantingDate = d.PlantingDate; c.ExpectedHarvestDate = d.ExpectedHarvestDate; c.Note = string.IsNullOrWhiteSpace(d.Note) ? null : d.Note.Trim();
    }

    /// <summary>Arazinin güncel ürününü en son ekilen mahsulle eşitler (uyarılar, rehber ve reçeteler bu alanı kullanır).</summary>
    private async Task SyncField(int fieldId)
    {
        var f = await fieldDal.GetAsync(x => x.Id == fieldId);
        var latest = await cropDal.Query().Where(c => c.FieldId == fieldId).OrderByDescending(c => c.PlantingDate).ThenByDescending(c => c.Id).FirstOrDefaultAsync();
        if (f == null || latest == null || (f.Crop == latest.Name && f.PlantingDate == latest.PlantingDate)) return;
        f.Crop = latest.Name; f.PlantingDate = latest.PlantingDate;
        await fieldDal.UpdateAsync(f);
    }

    private async Task<IDataResult<FieldCropDto>> Reload(int id, string msg)
    {
        var c = await Visible().FirstAsync(x => x.Id == id);
        var latestId = await cropDal.Query().Where(x => x.FieldId == c.FieldId).OrderByDescending(x => x.PlantingDate).ThenByDescending(x => x.Id).Select(x => x.Id).FirstAsync();
        return new SuccessDataResult<FieldCropDto>(Map(c, latestId), msg);
    }
}
