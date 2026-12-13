using System.Globalization;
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

/// <summary>Forum kuralları:
/// - Kategori ekleme/düzenleme/silme: yalnızca yönetici. Konusu olan kategori silinmez, pasife alınır.
/// - Konu ve yanıt: çiftçi ve mühendis. Sahibi düzenler; yanıtı olmayan konuyu sahibi silebilir. Yönetici her şeyi siler.
/// - Kilitli konuya yanıt yazılmaz; gizli içerik yalnızca yöneticiye görünür.
/// - Yanıtı "çözüm" olarak konu sahibi ya da bir mühendis işaretler.</summary>
public class ForumManager(IForumCategoryDal catDal, IForumTopicDal topicDal, IForumReplyDal replyDal, ICurrentUser current) : IForumService
{
    public const int PageSize = 20;
    private static readonly string[] Icons = ["message", "wheat", "bug", "droplets", "tractor", "sprout", "store", "cloud", "leaf", "help"];
    private bool CanWrite => current.IsAuthenticated && !current.IsAdmin;

    private static ForumAuthorDto Author(User? u) => new(u?.Id ?? 0, u?.FullName ?? "Silinmiş kullanıcı", u?.Role ?? UserRole.Farmer, u?.CompanyName, u?.District);

    // ---------- kategoriler ----------

    public async Task<IDataResult<List<ForumCategoryDto>>> GetCategoriesAsync()
    {
        var cats = await catDal.Query().Where(c => current.IsAdmin || c.IsActive).OrderBy(c => c.SortOrder).ThenBy(c => c.Name).ToListAsync();
        var admin = current.IsAdmin;
        var stats = await topicDal.Query().Where(t => admin || !t.IsHidden).GroupBy(t => t.CategoryId).Select(g => new
        {
            g.Key, Topics = g.Count(), Replies = g.Sum(t => t.Replies.Count(r => admin || !r.IsHidden)),
            Last = g.Max(t => (DateTime?)t.LastActivityAt),
            LastTitle = g.OrderByDescending(t => t.LastActivityAt).Select(t => t.Title).FirstOrDefault()
        }).ToDictionaryAsync(x => x.Key);
        return new SuccessDataResult<List<ForumCategoryDto>>(cats.Select(c => stats.TryGetValue(c.Id, out var s)
            ? new ForumCategoryDto(c.Id, c.Name, c.Description, c.Icon, c.SortOrder, c.IsActive, s.Topics, s.Replies, s.Last, s.LastTitle)
            : new ForumCategoryDto(c.Id, c.Name, c.Description, c.Icon, c.SortOrder, c.IsActive, 0, 0, null, null)).ToList());
    }

    private async Task<string?> ValidateCategory(ForumCategoryUpsertDto d, int? id)
    {
        if (!current.IsAdmin) return Messages.Forbidden;
        var name = d.Name?.Trim() ?? "";
        if (name.Length is < 2 or > 60) return "Kategori adı 2-60 karakter olmalıdır.";
        if (d.Description?.Length > 200) return "Açıklama en fazla 200 karakter olabilir.";
        if (d.Icon != null && !Icons.Contains(d.Icon)) return "Geçersiz simge.";
        var lower = name.ToLower(CultureInfo.GetCultureInfo("tr-TR"));
        var all = await catDal.Query().Where(c => c.Id != (id ?? 0)).Select(c => c.Name).ToListAsync();
        if (all.Any(n => n.ToLower(CultureInfo.GetCultureInfo("tr-TR")) == lower)) return "Bu adla bir kategori zaten var.";
        return null;
    }

    private async Task<ForumCategoryDto> CatDto(int id) => (await GetCategoriesAsync()).Data!.First(c => c.Id == id);

    public async Task<IDataResult<ForumCategoryDto>> AddCategoryAsync(ForumCategoryUpsertDto dto)
    {
        var err = await ValidateCategory(dto, null);
        if (err != null) return new ErrorDataResult<ForumCategoryDto>(err);
        var c = await catDal.AddAsync(new ForumCategory { Name = dto.Name.Trim(), Description = dto.Description?.Trim(), Icon = dto.Icon ?? "message", SortOrder = dto.SortOrder, IsActive = dto.IsActive });
        return new SuccessDataResult<ForumCategoryDto>(await CatDto(c.Id), "Kategori eklendi.");
    }

    public async Task<IDataResult<ForumCategoryDto>> UpdateCategoryAsync(int id, ForumCategoryUpsertDto dto)
    {
        var err = await ValidateCategory(dto, id);
        if (err != null) return new ErrorDataResult<ForumCategoryDto>(err);
        var c = await catDal.GetAsync(x => x.Id == id);
        if (c == null) return new ErrorDataResult<ForumCategoryDto>(Messages.NotFound);
        c.Name = dto.Name.Trim(); c.Description = dto.Description?.Trim(); c.Icon = dto.Icon ?? c.Icon; c.SortOrder = dto.SortOrder; c.IsActive = dto.IsActive;
        await catDal.UpdateAsync(c);
        return new SuccessDataResult<ForumCategoryDto>(await CatDto(c.Id), "Kategori güncellendi.");
    }

    public async Task<IResult> DeleteCategoryAsync(int id)
    {
        if (!current.IsAdmin) return new ErrorResult(Messages.Forbidden);
        var c = await catDal.GetAsync(x => x.Id == id);
        if (c == null) return new ErrorResult(Messages.NotFound);
        if (await topicDal.CountAsync(t => t.CategoryId == id) > 0)
        {
            c.IsActive = false; await catDal.UpdateAsync(c);
            return new SuccessResult("Kategoride konu olduğu için silinmedi, pasife alındı.");
        }
        await catDal.DeleteAsync(c);
        return new SuccessResult("Kategori silindi.");
    }

    // ---------- konular ----------

    private IQueryable<ForumTopic> VisibleTopics()
    {
        var admin = current.IsAdmin;
        return topicDal.Query().Where(t => admin || (!t.IsHidden && t.Category!.IsActive));
    }

    public async Task<IDataResult<ForumTopicPageDto>> GetTopicsAsync(int? categoryId, string? q, bool mine, int page)
    {
        page = Math.Max(1, page);
        var admin = current.IsAdmin;
        var query = VisibleTopics();
        if (categoryId is int c) query = query.Where(t => t.CategoryId == c);
        if (mine) query = query.Where(t => t.UserId == current.Id);
        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = $"%{q.Trim()}%";
            query = query.Where(t => EF.Functions.ILike(t.Title, term) || EF.Functions.ILike(t.Body, term));
        }
        var total = await query.CountAsync();
        var items = await query.OrderByDescending(t => t.IsPinned).ThenByDescending(t => t.LastActivityAt)
            .Skip((page - 1) * PageSize).Take(PageSize)
            .Select(t => new
            {
                t, Cat = t.Category!.Name, t.User,
                Replies = t.Replies.Count(r => admin || !r.IsHidden),
                Solved = t.Replies.Any(r => r.IsAccepted && !r.IsHidden),
                Eng = t.Replies.Any(r => !r.IsHidden && r.User!.Role == UserRole.Engineer)
            }).ToListAsync();
        var dto = items.Select(x => new ForumTopicListItemDto(x.t.Id, x.t.CategoryId, x.Cat, x.t.Title, Excerpt(x.t.Body), Author(x.User),
            x.Replies, x.t.ViewCount, x.t.IsPinned, x.t.IsLocked, x.t.IsHidden, x.Solved, x.Eng, x.t.Crop, x.t.CreatedAt, x.t.LastActivityAt)).ToList();
        return new SuccessDataResult<ForumTopicPageDto>(new ForumTopicPageDto(dto, total, page, PageSize));
    }

    private static string Excerpt(string s) { s = s.ReplaceLineEndings(" "); return s.Length > 160 ? s[..157] + "…" : s; }

    private async Task<ForumTopicDto?> Load(int id)
    {
        var t = await VisibleTopics().Include(x => x.Category).Include(x => x.User).Include(x => x.Replies).ThenInclude(r => r.User)
            .AsSplitQuery().FirstOrDefaultAsync(x => x.Id == id);
        if (t == null) return null;
        var replies = t.Replies.Where(r => current.IsAdmin || !r.IsHidden)
            .OrderByDescending(r => r.IsAccepted).ThenBy(r => r.CreatedAt)
            .Select(r => new ForumReplyDto(r.Id, Author(r.User), r.Body, r.IsAccepted, r.IsHidden, r.CreatedAt, r.UpdatedAt, r.UserId == current.Id || current.IsAdmin)).ToList();
        return new ForumTopicDto(t.Id, t.CategoryId, t.Category!.Name, t.Title, t.Body, t.PhotoUrl, t.Crop, Author(t.User), t.IsPinned, t.IsLocked, t.IsHidden,
            t.ViewCount, t.CreatedAt, t.UpdatedAt, replies, t.UserId == current.Id || current.IsAdmin, current.IsAdmin,
            CanWrite && (t.UserId == current.Id || current.IsEngineer), CanWrite && !t.IsLocked);
    }

    private async Task<IDataResult<ForumTopicDto>> Ok(int id, string? msg = null) =>
        await Load(id) is { } t ? new SuccessDataResult<ForumTopicDto>(t, msg) : new ErrorDataResult<ForumTopicDto>(Messages.NotFound);

    public async Task<IDataResult<ForumTopicDto>> GetTopicAsync(int id)
    {
        var t = await VisibleTopics().FirstOrDefaultAsync(x => x.Id == id);
        if (t == null) return new ErrorDataResult<ForumTopicDto>(Messages.NotFound);
        await topicDal.Query().Where(x => x.Id == id).ExecuteUpdateAsync(s => s.SetProperty(x => x.ViewCount, x => x.ViewCount + 1));
        return await Ok(id);
    }

    private static string? ValidateTopic(string? title, string? body, string? crop)
    {
        if ((title?.Trim().Length ?? 0) is < 5 or > 150) return "Başlık 5-150 karakter olmalıdır.";
        if ((body?.Trim().Length ?? 0) is < 10 or > 5000) return "Konu metni 10-5000 karakter olmalıdır.";
        if (crop?.Length > 60) return "Ürün adı çok uzun.";
        return null;
    }

    public async Task<IDataResult<ForumTopicDto>> CreateTopicAsync(ForumTopicCreateDto dto)
    {
        if (!CanWrite) return new ErrorDataResult<ForumTopicDto>("Konuları çiftçiler ve mühendisler açar.");
        var err = ValidateTopic(dto.Title, dto.Body, dto.Crop);
        if (err != null) return new ErrorDataResult<ForumTopicDto>(err);
        if (await catDal.CountAsync(c => c.Id == dto.CategoryId && c.IsActive) == 0) return new ErrorDataResult<ForumTopicDto>("Kategori bulunamadı.");
        var t = await topicDal.AddAsync(new ForumTopic { CategoryId = dto.CategoryId, UserId = current.Id, Title = dto.Title.Trim(), Body = dto.Body.Trim(), PhotoUrl = dto.PhotoUrl, Crop = string.IsNullOrWhiteSpace(dto.Crop) ? null : dto.Crop.Trim() });
        return await Ok(t.Id, "Konu açıldı.");
    }

    public async Task<IDataResult<ForumTopicDto>> UpdateTopicAsync(int id, ForumTopicUpdateDto dto)
    {
        var t = await topicDal.GetAsync(x => x.Id == id);
        if (t == null) return new ErrorDataResult<ForumTopicDto>(Messages.NotFound);
        if (t.UserId != current.Id && !current.IsAdmin) return new ErrorDataResult<ForumTopicDto>(Messages.Forbidden);
        var err = ValidateTopic(dto.Title, dto.Body, dto.Crop);
        if (err != null) return new ErrorDataResult<ForumTopicDto>(err);
        if (await catDal.CountAsync(c => c.Id == dto.CategoryId && (c.IsActive || current.IsAdmin)) == 0) return new ErrorDataResult<ForumTopicDto>("Kategori bulunamadı.");
        t.CategoryId = dto.CategoryId; t.Title = dto.Title.Trim(); t.Body = dto.Body.Trim(); t.Crop = string.IsNullOrWhiteSpace(dto.Crop) ? null : dto.Crop.Trim(); t.UpdatedAt = DateTime.UtcNow;
        await topicDal.UpdateAsync(t);
        return await Ok(id, "Konu güncellendi.");
    }

    public async Task<IResult> DeleteTopicAsync(int id)
    {
        var t = await topicDal.GetAsync(x => x.Id == id);
        if (t == null) return new ErrorResult(Messages.NotFound);
        if (!current.IsAdmin)
        {
            if (t.UserId != current.Id) return new ErrorResult(Messages.Forbidden);
            if (await replyDal.CountAsync(r => r.TopicId == id) > 0) return new ErrorResult("Yanıt almış konu silinemez; yöneticiden gizlemesini isteyebilirsiniz.");
        }
        await topicDal.DeleteAsync(t);
        return new SuccessResult("Konu silindi.");
    }

    public async Task<IDataResult<ForumTopicDto>> ModerateTopicAsync(int id, ForumModerateDto dto)
    {
        if (!current.IsAdmin) return new ErrorDataResult<ForumTopicDto>(Messages.Forbidden);
        var t = await topicDal.GetAsync(x => x.Id == id);
        if (t == null) return new ErrorDataResult<ForumTopicDto>(Messages.NotFound);
        if (dto.IsPinned is bool p) t.IsPinned = p;
        if (dto.IsLocked is bool l) t.IsLocked = l;
        if (dto.IsHidden is bool h) t.IsHidden = h;
        await topicDal.UpdateAsync(t);
        return await Ok(id, "Konu güncellendi.");
    }

    // ---------- yanıtlar ----------

    public async Task<IDataResult<ForumTopicDto>> ReplyAsync(int topicId, ForumReplyUpsertDto dto)
    {
        if (!CanWrite) return new ErrorDataResult<ForumTopicDto>("Yanıtları çiftçiler ve mühendisler yazar.");
        var t = await VisibleTopics().FirstOrDefaultAsync(x => x.Id == topicId);
        if (t == null) return new ErrorDataResult<ForumTopicDto>(Messages.NotFound);
        if (t.IsLocked) return new ErrorDataResult<ForumTopicDto>("Konu kilitli, yanıt yazılamaz.");
        var body = dto.Body?.Trim() ?? "";
        if (body.Length is < 2 or > 3000) return new ErrorDataResult<ForumTopicDto>("Yanıt 2-3000 karakter olmalıdır.");
        await replyDal.AddAsync(new ForumReply { TopicId = topicId, UserId = current.Id, Body = body });
        t.LastActivityAt = DateTime.UtcNow;
        await topicDal.UpdateAsync(t);
        return await Ok(topicId, "Yanıt gönderildi.");
    }

    public async Task<IDataResult<ForumTopicDto>> UpdateReplyAsync(int replyId, ForumReplyUpsertDto dto)
    {
        var r = await replyDal.GetAsync(x => x.Id == replyId);
        if (r == null) return new ErrorDataResult<ForumTopicDto>(Messages.NotFound);
        if (r.UserId != current.Id && !current.IsAdmin) return new ErrorDataResult<ForumTopicDto>(Messages.Forbidden);
        var body = dto.Body?.Trim() ?? "";
        if (body.Length is < 2 or > 3000) return new ErrorDataResult<ForumTopicDto>("Yanıt 2-3000 karakter olmalıdır.");
        r.Body = body; r.UpdatedAt = DateTime.UtcNow;
        await replyDal.UpdateAsync(r);
        return await Ok(r.TopicId, "Yanıt güncellendi.");
    }

    public async Task<IDataResult<ForumTopicDto>> DeleteReplyAsync(int replyId)
    {
        var r = await replyDal.GetAsync(x => x.Id == replyId);
        if (r == null) return new ErrorDataResult<ForumTopicDto>(Messages.NotFound);
        if (r.UserId != current.Id && !current.IsAdmin) return new ErrorDataResult<ForumTopicDto>(Messages.Forbidden);
        await replyDal.DeleteAsync(r);
        return await Ok(r.TopicId, "Yanıt silindi.");
    }

    public async Task<IDataResult<ForumTopicDto>> SetReplyHiddenAsync(int replyId, bool hidden)
    {
        if (!current.IsAdmin) return new ErrorDataResult<ForumTopicDto>(Messages.Forbidden);
        var r = await replyDal.GetAsync(x => x.Id == replyId);
        if (r == null) return new ErrorDataResult<ForumTopicDto>(Messages.NotFound);
        r.IsHidden = hidden; if (hidden) r.IsAccepted = false;
        await replyDal.UpdateAsync(r);
        return await Ok(r.TopicId, hidden ? "Yanıt gizlendi." : "Yanıt görünür yapıldı.");
    }

    public async Task<IDataResult<ForumTopicDto>> ToggleAcceptAsync(int replyId)
    {
        var r = await replyDal.GetAsync(x => x.Id == replyId, x => x.Topic);
        if (r == null || r.IsHidden) return new ErrorDataResult<ForumTopicDto>(Messages.NotFound);
        if (!CanWrite || (r.Topic!.UserId != current.Id && !current.IsEngineer)) return new ErrorDataResult<ForumTopicDto>("Çözümü konu sahibi ya da bir mühendis işaretler.");
        r.IsAccepted = !r.IsAccepted;
        await replyDal.UpdateAsync(r);
        return await Ok(r.TopicId, r.IsAccepted ? "Çözüm olarak işaretlendi." : "Çözüm işareti kaldırıldı.");
    }
}

public class AdminManager(IUserDal userDal, IFieldDal fieldDal, IForumTopicDal topicDal, IForumReplyDal replyDal, IConversationDal convDal,
    IChatMessageDal msgDal, IFarmerFollowDal followDal, ICurrentUser current) : IAdminService
{
    public async Task<IDataResult<AdminStatsDto>> GetStatsAsync()
    {
        if (!current.IsAdmin) return new ErrorDataResult<AdminStatsDto>(Messages.Forbidden);
        return new SuccessDataResult<AdminStatsDto>(new AdminStatsDto(
            await userDal.CountAsync(u => u.Role == UserRole.Farmer), await userDal.CountAsync(u => u.Role == UserRole.Engineer),
            await userDal.CountAsync(u => u.Role == UserRole.Admin), await fieldDal.CountAsync(),
            await topicDal.CountAsync(), await replyDal.CountAsync(),
            await topicDal.CountAsync(t => t.IsHidden) + await replyDal.CountAsync(r => r.IsHidden),
            await convDal.CountAsync(), await msgDal.CountAsync(), await followDal.CountAsync(f => f.Status == FollowStatus.Bekliyor)));
    }

    public async Task<IDataResult<List<AdminUserDto>>> GetUsersAsync(string? q)
    {
        if (!current.IsAdmin) return new ErrorDataResult<List<AdminUserDto>>(Messages.Forbidden);
        var query = userDal.Query();
        if (!string.IsNullOrWhiteSpace(q)) { var t = $"%{q.Trim()}%"; query = query.Where(u => EF.Functions.ILike(u.FullName, t) || (u.Phone != null && u.Phone.Contains(q.Trim()))); }
        var list = await query.OrderBy(u => u.Role).ThenBy(u => u.FullName).Take(500).ToListAsync();
        return new SuccessDataResult<List<AdminUserDto>>(list.Select(u => new AdminUserDto(u.Id, u.FullName, u.Role, u.Phone, u.Email, u.CompanyName, u.District,
            u.DiplomaPath != null, u.CreatedAt)).ToList());
    }
}
