using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Business.Mapping;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Concrete;

public class UserManager(IUserDal userDal, ICurrentUser current, IFarmerAccessService access) : IUserService
{
    public async Task<IDataResult<UserDto>> GetMeAsync()
    {
        var u = await userDal.GetAsync(x => x.Id == current.Id);
        return u == null ? new ErrorDataResult<UserDto>(Messages.NotFound) : new SuccessDataResult<UserDto>(u.ToDto(includePrivate: true));
    }

    private static readonly string[] Languages = ["tr", "en", "de"];
    public async Task<IResult> SetLanguageAsync(string language)
    {
        var code = language?.Trim().ToLowerInvariant();
        if (code == null || !Languages.Contains(code)) return new ErrorResult("Desteklenmeyen dil.");
        var u = await userDal.GetAsync(x => x.Id == current.Id);
        if (u == null) return new ErrorResult(Messages.NotFound);
        u.Language = code;
        await userDal.UpdateAsync(u);
        return new SuccessResult("Dil kaydedildi.");
    }

    public async Task<IDataResult<List<FarmerSummaryDto>>> GetFarmersAsync()
    {
        var linked = access.LinkedFarmerIds();
        var list = await userDal.Query().Where(u => u.Role == UserRole.Farmer && linked.Contains(u.Id)).Include(u => u.Fields).OrderBy(u => u.FullName).ToListAsync();
        return new SuccessDataResult<List<FarmerSummaryDto>>(list.Select(u => new FarmerSummaryDto(u.Id, u.FullName, u.Phone, u.Village, u.District,
            u.Fields.Count, u.Fields.Sum(f => f.AreaDecare), u.Fields.Select(f => f.Crop).Distinct().ToList())).ToList());
    }
}
