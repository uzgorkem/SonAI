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

public class FieldActivityManager(IFieldActivityDal activityDal, IFieldDal fieldDal, ICurrentUser current, ActivityCreateValidator validator) : IFieldActivityService
{
    private async Task<Field?> AccessibleField(int fieldId)
    {
        var f = await fieldDal.GetAsync(x => x.Id == fieldId);
        return f != null && (current.IsEngineer || f.UserId == current.Id) ? f : null;
    }

    public async Task<IDataResult<List<ActivityDto>>> GetByFieldAsync(int fieldId)
    {
        if (await AccessibleField(fieldId) == null) return new ErrorDataResult<List<ActivityDto>>(Messages.NotFound);
        var list = await activityDal.GetListAsync(a => a.FieldId == fieldId);
        return new SuccessDataResult<List<ActivityDto>>(list.OrderByDescending(a => a.Date).ThenByDescending(a => a.Id).Select(a => a.ToDto()).ToList());
    }

    public async Task<IDataResult<ActivityDto>> AddAsync(int fieldId, ActivityCreateDto dto)
    {
        var v = ValidationTool.Validate(validator, dto);
        if (!v.Success) return new ErrorDataResult<ActivityDto>(v.Message);
        var f = await AccessibleField(fieldId);
        if (f == null || f.UserId != current.Id) return new ErrorDataResult<ActivityDto>(Messages.Forbidden);
        var a = await activityDal.AddAsync(new FieldActivity
        { FieldId = fieldId, Type = dto.Type, Date = dto.Date, Product = dto.Product, Dose = dto.Dose, Note = dto.Note, PhotoUrl = dto.PhotoUrl });
        return new SuccessDataResult<ActivityDto>(a.ToDto(), Messages.ActivityAdded);
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        var a = await activityDal.GetAsync(x => x.Id == id, x => x.Field);
        if (a == null) return new ErrorResult(Messages.NotFound);
        if (a.Field!.UserId != current.Id) return new ErrorResult(Messages.Forbidden);
        await activityDal.DeleteAsync(a);
        return new SuccessResult();
    }
}
