using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Concrete;

/// <summary>Özet ekranı. Çiftçi kendi arazileri, mühendis tüm bölge üzerinden istatistik görür.</summary>
public class DashboardManager(IUserDal userDal, IFieldDal fieldDal, IFieldActivityDal activityDal, IQuestionDal questionDal,
    IAiAnalysisDal aiDal, IAlertService alertService, ICurrentUser current, IFarmerAccessService access) : IDashboardService
{
    public async Task<IDataResult<DashboardDto>> GetDashboardAsync()
    {
        var eng = current.IsEngineer;
        var me = current.Id;
        var since30 = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-30));
        var since7 = DateTime.UtcNow.AddDays(-7);

        var linked = access.LinkedFarmerIds();
        var fields = await fieldDal.Query().Where(f => f.UserId == me || linked.Contains(f.UserId)).ToListAsync();
        var activities = await activityDal.Query().Include(a => a.Field).ThenInclude(f => f!.User)
            .Where(a => a.Field!.UserId == me || linked.Contains(a.Field!.UserId)).ToListAsync();
        var questions = questionDal.Query().Where(q => eng || q.UserId == me);
        var alerts = await alertService.GetActiveAsync();

        var recent = activities.OrderByDescending(a => a.Date).ThenByDescending(a => a.Id).Take(6)
            .Select(a => new RecentActivityDto(a.Id, a.FieldId, a.Field!.Name, a.Field.Crop, a.Field.User?.FullName ?? "", a.Type, a.Date, a.Product)).ToList();

        return new SuccessDataResult<DashboardDto>(new DashboardDto(
            eng ? UserRole.Engineer : UserRole.Farmer,
            eng ? await linked.CountAsync() : 1,
            fields.Count, fields.Sum(f => f.AreaDecare),
            await questions.CountAsync(q => q.Status == QuestionStatus.Bekliyor),
            await questions.CountAsync(q => q.Status == QuestionStatus.Yanitlandi),
            alerts.Data?.Count ?? 0,
            await aiDal.Query().CountAsync(a => a.CreatedAt >= since7 && (a.UserId == me || linked.Contains(a.UserId))),
            activities.Count(a => a.Date >= since30),
            fields.GroupBy(f => f.Crop).OrderByDescending(g => g.Sum(f => f.AreaDecare)).ToDictionary(g => g.Key, g => g.Sum(f => f.AreaDecare)),
            activities.Where(a => a.Date >= since30.AddDays(-60)).GroupBy(a => a.Type.ToString()).OrderByDescending(g => g.Count()).ToDictionary(g => g.Key, g => g.Count()),
            recent));
    }
}
