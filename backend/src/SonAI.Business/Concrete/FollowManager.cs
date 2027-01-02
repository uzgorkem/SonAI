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

public class FarmerAccessManager(IFarmerFollowDal follows, ICurrentUser current) : IFarmerAccessService
{
    public IQueryable<int> LinkedFarmerIds()
    {
        var me = current.Id;
        return follows.Query().Where(f => f.EngineerId == me && f.Status == FollowStatus.Onaylandi).Select(f => f.FarmerId);
    }

    public async Task<bool> CanSeeAsync(int ownerId) =>
        ownerId == current.Id || (current.IsEngineer && await LinkedFarmerIds().AnyAsync(x => x == ownerId));
}

/// <summary>Takip sistemi. Kurallar:
/// - Yalnızca çiftçi takip isteği gönderir, yalnızca isteğin mühendisi onaylar/reddeder.
/// - Reddedilen istek çiftçi tarafından yeniden gönderilebilir (Bekliyor'a döner).
/// - Onaydan önce mühendis çiftçinin telefonunu ve arazi bilgisini göremez.</summary>
public class FollowManager(IFarmerFollowDal followDal, IUserDal userDal, IFieldDal fieldDal, IChatNotifier notifier, ICurrentUser current) : IFollowService
{
    private IQueryable<FarmerFollow> Q() => followDal.Query().Include(f => f.Farmer).Include(f => f.Engineer);

    private async Task<FollowDto> Map(FarmerFollow f)
    {
        var ok = f.Status == FollowStatus.Onaylandi;
        int? count = null; decimal? total = null;
        if (ok)
        {
            var fields = await fieldDal.Query().Where(x => x.UserId == f.FarmerId).Select(x => x.AreaDecare).ToListAsync();
            count = fields.Count; total = fields.Sum();
        }
        return new FollowDto(f.Id, f.FarmerId, f.Farmer!.FullName, f.Farmer.District, f.Farmer.Village, ok || !current.IsEngineer ? f.Farmer.Phone : null,
            count, total, f.EngineerId, f.Engineer!.FullName, f.Engineer.CompanyName, f.Status, f.Note, f.CreatedAt, f.RespondedAt);
    }

    public async Task<IDataResult<List<EngineerCardDto>>> GetEngineersAsync()
    {
        var engineers = await userDal.Query().Where(u => u.Role == UserRole.Engineer).OrderBy(u => u.FullName).ToListAsync();
        var counts = await followDal.Query().Where(f => f.Status == FollowStatus.Onaylandi).GroupBy(f => f.EngineerId)
            .Select(g => new { g.Key, C = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.C);
        var mine = current.IsEngineer ? new Dictionary<int, FarmerFollow>()
            : await followDal.Query().Where(f => f.FarmerId == current.Id).ToDictionaryAsync(f => f.EngineerId);
        return new SuccessDataResult<List<EngineerCardDto>>(engineers.Select(e => new EngineerCardDto(e.Id, e.FullName, e.CompanyName, e.District, e.City,
            counts.GetValueOrDefault(e.Id), mine.TryGetValue(e.Id, out var f) ? f.Id : null, mine.TryGetValue(e.Id, out var f2) ? f2.Status : null)).ToList());
    }

    public async Task<IDataResult<List<FollowDto>>> GetMineAsync(FollowStatus? status)
    {
        var q = Q().Where(f => current.IsEngineer ? f.EngineerId == current.Id : f.FarmerId == current.Id);
        if (status is FollowStatus s) q = q.Where(f => f.Status == s);
        var list = await q.OrderBy(f => f.Status).ThenByDescending(f => f.CreatedAt).ToListAsync();
        var result = new List<FollowDto>();
        foreach (var f in list) result.Add(await Map(f));
        return new SuccessDataResult<List<FollowDto>>(result);
    }

    public async Task<IDataResult<FollowDto>> RequestAsync(FollowRequestDto dto)
    {
        if (current.IsEngineer) return new ErrorDataResult<FollowDto>("Takip isteğini çiftçiler gönderir.");
        if (dto.Note?.Length > 300) return new ErrorDataResult<FollowDto>("Not en fazla 300 karakter olabilir.");
        var eng = await userDal.GetAsync(u => u.Id == dto.EngineerId && u.Role == UserRole.Engineer);
        if (eng == null) return new ErrorDataResult<FollowDto>("Mühendis bulunamadı.");
        var f = await followDal.GetAsync(x => x.FarmerId == current.Id && x.EngineerId == eng.Id);
        if (f != null)
        {
            if (f.Status != FollowStatus.Reddedildi) return new ErrorDataResult<FollowDto>(f.Status == FollowStatus.Onaylandi ? "Bu mühendisi zaten takip ediyorsunuz." : "İsteğiniz onay bekliyor.");
            f.Status = FollowStatus.Bekliyor; f.Note = dto.Note?.Trim(); f.RespondedAt = null; f.CreatedAt = DateTime.UtcNow;
            await followDal.UpdateAsync(f);
        }
        else
        {
            f = new FarmerFollow { FarmerId = current.Id, EngineerId = eng.Id, Note = dto.Note?.Trim() };
            try { await followDal.AddAsync(f); }
            catch (DbUpdateException) { return new ErrorDataResult<FollowDto>("İsteğiniz onay bekliyor."); }
        }
        var result = await Map(await Q().FirstAsync(x => x.Id == f.Id));
        await notifier.NotifyAsync(eng.Id, "follow", new { type = "request", id = f.Id, farmerName = result.FarmerName });
        return new SuccessDataResult<FollowDto>(result, "Takip isteği gönderildi. Mühendis onayladığında verilerinizi görebilecek.");
    }

    private async Task<IDataResult<FollowDto>> Respond(int id, FollowStatus status, string message)
    {
        var f = await Q().FirstOrDefaultAsync(x => x.Id == id && x.EngineerId == current.Id);
        if (f == null) return new ErrorDataResult<FollowDto>(Messages.NotFound);
        if (f.Status == status) return new SuccessDataResult<FollowDto>(await Map(f), message);
        if (f.Status == FollowStatus.Onaylandi && status == FollowStatus.Reddedildi)
            return new ErrorDataResult<FollowDto>("Onaylı bağlantı reddedilemez; bağlantıyı kaldırın.");
        f.Status = status; f.RespondedAt = DateTime.UtcNow;
        await followDal.UpdateAsync(f);
        await notifier.NotifyAsync(f.FarmerId, "follow", new { type = status == FollowStatus.Onaylandi ? "approved" : "rejected", id = f.Id, engineerName = f.Engineer!.FullName });
        return new SuccessDataResult<FollowDto>(await Map(f), message);
    }

    public Task<IDataResult<FollowDto>> ApproveAsync(int id) => Respond(id, FollowStatus.Onaylandi, "Bağlantı onaylandı. Çiftçinin verilerini artık görebilirsiniz.");
    public Task<IDataResult<FollowDto>> RejectAsync(int id) => Respond(id, FollowStatus.Reddedildi, "İstek reddedildi.");

    public async Task<IResult> RemoveAsync(int id)
    {
        var f = await followDal.GetAsync(x => x.Id == id && (x.FarmerId == current.Id || x.EngineerId == current.Id));
        if (f == null) return new ErrorResult(Messages.NotFound);
        await followDal.DeleteAsync(f);
        var other = f.FarmerId == current.Id ? f.EngineerId : f.FarmerId;
        await notifier.NotifyAsync(other, "follow", new { type = "removed", id = f.Id });
        return new SuccessResult(f.FarmerId == current.Id ? "Takip bırakıldı." : "Bağlantı kaldırıldı.");
    }

    public async Task<IDataResult<int>> GetPendingCountAsync() => new SuccessDataResult<int>(current.IsEngineer
        ? await followDal.CountAsync(f => f.EngineerId == current.Id && f.Status == FollowStatus.Bekliyor) : 0);
}
