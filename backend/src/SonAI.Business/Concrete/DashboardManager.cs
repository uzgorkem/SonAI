using SonAI.Business.Abstract;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Concrete;

public class DashboardManager(IUserDal userDal, IFieldDal fieldDal, IQuestionDal questionDal, IAlertDal alertDal, IAiAnalysisDal aiDal) : IDashboardService
{
    public async Task<IDataResult<DashboardDto>> GetEngineerDashboardAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var since = DateTime.UtcNow.AddDays(-7);
        var fields = await fieldDal.GetListAsync();
        return new SuccessDataResult<DashboardDto>(new DashboardDto(
            await userDal.CountAsync(u => u.Role == UserRole.Farmer), fields.Count, fields.Sum(f => f.AreaDecare),
            await questionDal.CountAsync(q => q.Status == QuestionStatus.Bekliyor),
            await alertDal.CountAsync(a => a.ValidUntil >= today),
            await aiDal.CountAsync(a => a.CreatedAt >= since),
            fields.GroupBy(f => f.Crop).ToDictionary(g => g.Key, g => g.Sum(f => f.AreaDecare))));
    }
}
