using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Business.Mapping;
using SonAI.Business.ValidationRules;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Concrete;

public class AlertManager(IAlertDal alertDal, IUserDal userDal, ICurrentUser current, AlertCreateValidator validator) : IAlertService
{
    /// <summary>Çiftçi: sadece ektiği ürüne ve ilçesine uyan aktif uyarılar. Mühendis: tüm aktif uyarılar.</summary>
    public async Task<IDataResult<List<AlertDto>>> GetActiveAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var q = alertDal.Query().Include(a => a.CreatedBy).Where(a => a.ValidUntil >= today);
        if (!current.IsEngineer)
        {
            var me = await userDal.Query().Include(u => u.Fields).FirstAsync(u => u.Id == current.Id);
            var crops = me.Fields.Select(f => f.Crop).Distinct().ToList();
            q = q.Where(a => (a.Crop == null || crops.Contains(a.Crop)) && (a.District == null || a.District == me.District));
        }
        var list = await q.OrderByDescending(a => a.Severity).ThenByDescending(a => a.CreatedAt).ToListAsync();
        return new SuccessDataResult<List<AlertDto>>(list.Select(a => a.ToDto()).ToList());
    }

    public async Task<IDataResult<AlertDto>> CreateAsync(AlertCreateDto dto)
    {
        var v = ValidationTool.Validate(validator, dto);
        if (!v.Success) return new ErrorDataResult<AlertDto>(v.Message);
        var a = await alertDal.AddAsync(new Alert
        {
            CreatedById = current.Id, Title = dto.Title, Message = dto.Message, Severity = dto.Severity, ValidUntil = dto.ValidUntil,
            Crop = string.IsNullOrWhiteSpace(dto.Crop) ? null : dto.Crop, District = string.IsNullOrWhiteSpace(dto.District) ? null : dto.District
        });
        a.CreatedBy = await userDal.GetAsync(u => u.Id == current.Id);
        return new SuccessDataResult<AlertDto>(a.ToDto(), Messages.AlertPublished);
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        var a = await alertDal.GetAsync(x => x.Id == id);
        if (a == null) return new ErrorResult(Messages.NotFound);
        await alertDal.DeleteAsync(a);
        return new SuccessResult();
    }
}

public class DiseaseGuideManager(IDiseaseGuideDal guideDal) : IDiseaseGuideService
{
    public async Task<IDataResult<List<DiseaseGuideDto>>> GetListAsync(string? crop)
    {
        var list = await guideDal.GetListAsync(string.IsNullOrWhiteSpace(crop) ? null : g => g.Crop == crop);
        return new SuccessDataResult<List<DiseaseGuideDto>>(list.OrderBy(g => g.Crop).ThenBy(g => g.Name).Select(g => g.ToDto()).ToList());
    }
}
