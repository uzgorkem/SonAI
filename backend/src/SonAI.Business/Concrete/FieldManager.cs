using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Business.Mapping;
using SonAI.Business.ValidationRules;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Geo;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Concrete;

public class FieldManager(IFieldDal fieldDal, ICurrentUser current, IFarmerAccessService access, FieldUpsertValidator validator) : IFieldService
{
    private IQueryable<Field> Visible() => fieldDal.Query().Include(f => f.User).Include(f => f.Activities)
        .Where(f => f.UserId == current.Id || access.LinkedFarmerIds().Contains(f.UserId));

    public async Task<IDataResult<List<FieldDto>>> GetListAsync() =>
        new SuccessDataResult<List<FieldDto>>((await Visible().OrderBy(f => f.Name).ToListAsync()).Select(f => f.ToDto()).ToList());

    public async Task<IDataResult<FieldDto>> GetByIdAsync(int id)
    {
        var f = await Visible().FirstOrDefaultAsync(x => x.Id == id);
        return f == null ? new ErrorDataResult<FieldDto>(Messages.NotFound) : new SuccessDataResult<FieldDto>(f.ToDto());
    }

    public async Task<IDataResult<FieldDto>> AddAsync(FieldUpsertDto dto)
    {
        var v = ValidationTool.Validate(validator, dto);
        if (!v.Success) return new ErrorDataResult<FieldDto>(v.Message);
        if (current.IsEngineer) return new ErrorDataResult<FieldDto>(Messages.Forbidden);
        if (string.IsNullOrWhiteSpace(dto.Crop)) return new ErrorDataResult<FieldDto>("Ekili ürünü seçiniz.");
        var f = new Field { UserId = current.Id, Crop = dto.Crop.Trim(), PlantingDate = dto.PlantingDate };
        Apply(f, dto);
        // İlk mahsul kaydı: arazinin ürün geçmişi Mahsul modülünde başlar.
        f.Crops.Add(new FieldCrop { Name = f.Crop, PlantingDate = dto.PlantingDate ?? DateOnly.FromDateTime(DateTime.UtcNow) });
        await fieldDal.AddAsync(f);
        return await GetAfterSave(f.Id, Messages.FieldAdded);
    }

    public async Task<IDataResult<FieldDto>> UpdateAsync(int id, FieldUpsertDto dto)
    {
        var v = ValidationTool.Validate(validator, dto);
        if (!v.Success) return new ErrorDataResult<FieldDto>(v.Message);
        var f = await fieldDal.GetAsync(x => x.Id == id);
        if (f == null) return new ErrorDataResult<FieldDto>(Messages.NotFound);
        if (f.UserId != current.Id) return new ErrorDataResult<FieldDto>(Messages.Forbidden);
        Apply(f, dto);
        await fieldDal.UpdateAsync(f);
        return await GetAfterSave(f.Id, Messages.FieldUpdated);
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        var f = await fieldDal.GetAsync(x => x.Id == id);
        if (f == null) return new ErrorResult(Messages.NotFound);
        if (f.UserId != current.Id) return new ErrorResult(Messages.Forbidden);
        await fieldDal.DeleteAsync(f);
        return new SuccessResult(Messages.FieldDeleted);
    }

    public async Task<IResult> AppendNoteAsync(int id, string text)
    {
        var f = await fieldDal.GetAsync(x => x.Id == id);
        if (f == null) return new ErrorResult(Messages.NotFound);
        if (!await access.CanSeeAsync(f.UserId)) return new ErrorResult(Messages.Forbidden);
        var line = $"[{DateTime.Now:dd.MM.yyyy}] {text}";
        f.Note = string.IsNullOrWhiteSpace(f.Note) ? line : f.Note + "\n" + line;
        await fieldDal.UpdateAsync(f);
        return new SuccessResult(Messages.NoteSaved);
    }

    private async Task<IDataResult<FieldDto>> GetAfterSave(int id, string msg)
    {
        var r = await GetByIdAsync(id);
        return new SuccessDataResult<FieldDto>(r.Data!, msg);
    }

    /// <summary>Ad, mevki, sulama, not ve konum/sınır. Ürün bilgisi Mahsul modülünden yönetilir.
    /// Sınır verilirse alan (dekar) ve merkez poligondan hesaplanır; istemcinin gönderdiği alana güvenilmez.</summary>
    private static void Apply(Field f, FieldUpsertDto d)
    {
        f.Name = d.Name.Trim(); f.Village = d.Village?.Trim(); f.City = d.City?.Trim(); f.District = d.District?.Trim(); f.IrrigationType = d.IrrigationType; f.Note = d.Note;
        if (d.Boundary is { Count: >= 3 } ring)
        {
            f.BoundaryJson = GeoUtil.Serialize(ring);
            f.AreaDecare = Math.Round((decimal)(GeoUtil.AreaM2(ring) / 1000.0), 2);
            (f.Latitude, f.Longitude) = GeoUtil.Centroid(ring);
        }
        else
        {
            f.BoundaryJson = null; f.AreaDecare = d.AreaDecare; f.Latitude = d.Latitude; f.Longitude = d.Longitude;
        }
    }
}
