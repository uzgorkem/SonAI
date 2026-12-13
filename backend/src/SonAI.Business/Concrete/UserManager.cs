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

public class UserManager(IUserDal userDal, ICurrentUser current) : IUserService
{
    public async Task<IDataResult<UserDto>> GetMeAsync()
    {
        var u = await userDal.GetAsync(x => x.Id == current.Id);
        return u == null ? new ErrorDataResult<UserDto>(Messages.NotFound) : new SuccessDataResult<UserDto>(u.ToDto(includePrivate: true));
    }

    public async Task<IDataResult<List<FarmerSummaryDto>>> GetFarmersAsync()
    {
        var list = await userDal.Query().Where(u => u.Role == UserRole.Farmer).Include(u => u.Fields).OrderBy(u => u.FullName).ToListAsync();
        return new SuccessDataResult<List<FarmerSummaryDto>>(list.Select(u => new FarmerSummaryDto(u.Id, u.FullName, u.Phone, u.Village, u.District,
            u.Fields.Count, u.Fields.Sum(f => f.AreaDecare), u.Fields.Select(f => f.Crop).Distinct().ToList())).ToList());
    }
}
