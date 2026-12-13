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

/// <summary>Çiftçi ↔ mühendis mesajlaşma. Kurallar:
/// - Sohbet yalnızca bir çiftçi ile bir mühendis arasında açılır (çift başına tek sohbet).
/// - Mesajları yalnızca iki katılımcı görür ve yazar.
/// - Eklenen kayıt (arazi, reçete, teşhis) o sohbetteki çiftçiye ait olmalıdır.</summary>
public class ChatManager(IConversationDal convDal, IChatMessageDal msgDal, IUserDal userDal, IFieldDal fieldDal,
    IPrescriptionDal rxDal, IAiAnalysisDal aiDal, IChatNotifier notifier, ICurrentUser current, IFarmerAccessService access) : IChatService
{
    public const int MaxText = 2000;

    private IQueryable<Conversation> Mine() => convDal.Query().Include(c => c.Farmer).Include(c => c.Engineer)
        .Where(c => c.FarmerId == current.Id || c.EngineerId == current.Id);

    private ConversationDto Map(Conversation c, int unread)
    {
        var other = c.FarmerId == current.Id ? c.Engineer! : c.Farmer!;
        return new ConversationDto(c.Id, other.Id, other.FullName, other.Role, other.CompanyName, other.District, c.LastMessageAt, c.LastMessagePreview, unread);
    }

    private Task<int> Unread(int conversationId) =>
        msgDal.CountAsync(m => m.ConversationId == conversationId && m.SenderId != current.Id && m.ReadAt == null);

    public async Task<IDataResult<List<ChatContactDto>>> GetContactsAsync()
    {
        var targetRole = current.IsEngineer ? UserRole.Farmer : UserRole.Engineer;
        // Mühendis yalnızca onaylı bağlantılı çiftçilere yeni mesaj başlatır; çiftçi tüm mühendislere yazabilir.
        var linked = access.LinkedFarmerIds();
        var users = await userDal.Query().Where(u => u.Role == targetRole && u.Id != current.Id && (!current.IsEngineer || linked.Contains(u.Id)))
            .OrderBy(u => u.FullName).ToListAsync();
        var convs = await convDal.Query().Where(c => c.FarmerId == current.Id || c.EngineerId == current.Id)
            .Select(c => new { c.Id, Other = c.FarmerId == current.Id ? c.EngineerId : c.FarmerId }).ToListAsync();
        var byOther = convs.ToDictionary(x => x.Other, x => x.Id);
        return new SuccessDataResult<List<ChatContactDto>>(users.Select(u =>
            new ChatContactDto(u.Id, u.FullName, u.Role, u.CompanyName, u.District, byOther.TryGetValue(u.Id, out var cid) ? cid : null)).ToList());
    }

    public async Task<IDataResult<List<ConversationDto>>> GetConversationsAsync()
    {
        var list = await Mine().OrderByDescending(c => c.LastMessageAt).ToListAsync();
        var ids = list.Select(c => c.Id).ToList();
        var unread = await msgDal.Query().Where(m => ids.Contains(m.ConversationId) && m.SenderId != current.Id && m.ReadAt == null)
            .GroupBy(m => m.ConversationId).Select(g => new { g.Key, Count = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.Count);
        return new SuccessDataResult<List<ConversationDto>>(list.Select(c => Map(c, unread.GetValueOrDefault(c.Id))).ToList());
    }

    public async Task<IDataResult<ConversationDto>> GetConversationAsync(int id)
    {
        var c = await Mine().FirstOrDefaultAsync(x => x.Id == id);
        return c == null ? new ErrorDataResult<ConversationDto>(Messages.NotFound) : new SuccessDataResult<ConversationDto>(Map(c, await Unread(c.Id)));
    }

    public async Task<IDataResult<ConversationDto>> OpenAsync(int otherUserId)
    {
        if (current.IsAdmin) return new ErrorDataResult<ConversationDto>("Mesajlaşma çiftçi ve mühendisler içindir.");
        var other = await userDal.GetAsync(u => u.Id == otherUserId);
        if (other == null) return new ErrorDataResult<ConversationDto>("Kullanıcı bulunamadı.");
        var expected = current.IsEngineer ? UserRole.Farmer : UserRole.Engineer;
        if (other.Role != expected)
            return new ErrorDataResult<ConversationDto>(current.IsEngineer ? "Mühendis yalnızca çiftçilerle mesajlaşabilir." : "Çiftçi yalnızca mühendislerle mesajlaşabilir.");
        int farmerId = current.IsEngineer ? other.Id : current.Id, engineerId = current.IsEngineer ? current.Id : other.Id;
        var c = await convDal.GetAsync(x => x.FarmerId == farmerId && x.EngineerId == engineerId);
        if (c == null && current.IsEngineer && !await access.CanSeeAsync(farmerId))
            return new ErrorDataResult<ConversationDto>("Bu çiftçiyle onaylı bağlantınız yok. Çiftçi sizi takip edip onayladığınızda mesaj başlatabilirsiniz.");
        if (c == null)
        {
            c = new Conversation { FarmerId = farmerId, EngineerId = engineerId, LastMessageAt = DateTime.UtcNow };
            try { await convDal.AddAsync(c); }
            catch (DbUpdateException)
            {
                // Aynı anda iki istek: benzersiz indeks ikinciyi reddeder, var olanı döneriz.
                c = await convDal.GetAsync(x => x.FarmerId == farmerId && x.EngineerId == engineerId);
                if (c == null) throw;
            }
        }
        return await GetConversationAsync(c.Id);
    }

    public async Task<int?> GetOtherParticipantAsync(int conversationId, int userId)
    {
        var c = await convDal.GetAsync(x => x.Id == conversationId);
        if (c == null) return null;
        return c.FarmerId == userId ? c.EngineerId : c.EngineerId == userId ? c.FarmerId : null;
    }

    public async Task<IDataResult<List<ChatMessageDto>>> GetMessagesAsync(int conversationId, int? beforeId, int take)
    {
        var c = await Mine().FirstOrDefaultAsync(x => x.Id == conversationId);
        if (c == null) return new ErrorDataResult<List<ChatMessageDto>>(Messages.NotFound);
        take = Math.Clamp(take, 1, 100);
        var q = msgDal.Query().Where(m => m.ConversationId == conversationId);
        if (beforeId is int b) q = q.Where(m => m.Id < b);
        var page = await q.OrderByDescending(m => m.Id).Take(take).ToListAsync();
        page.Reverse();
        var refs = await ResolveRefs(page);
        return new SuccessDataResult<List<ChatMessageDto>>(page.Select(m => ToDto(m, refs)).ToList());
    }

    public async Task<IDataResult<ChatMessageDto>> SendAsync(int conversationId, ChatMessageSendDto dto)
    {
        var c = await convDal.GetAsync(x => x.Id == conversationId);
        if (c == null || (c.FarmerId != current.Id && c.EngineerId != current.Id)) return new ErrorDataResult<ChatMessageDto>(Messages.NotFound);
        var text = dto.Text?.Trim();
        if (string.IsNullOrEmpty(text)) text = null;
        if (text == null && dto.RefType == null) return new ErrorDataResult<ChatMessageDto>("Boş mesaj gönderilemez.");
        if (text?.Length > MaxText) return new ErrorDataResult<ChatMessageDto>($"Mesaj en fazla {MaxText} karakter olabilir.");
        if ((dto.RefType == null) != (dto.RefId == null)) return new ErrorDataResult<ChatMessageDto>("Eklenen kayıt eksik.");
        if (dto.RefType is ChatRefType t && !await RefAllowed(c, t, dto.RefId!.Value))
            return new ErrorDataResult<ChatMessageDto>("Eklenen kayıt bu sohbetteki çiftçiye ait değil veya bulunamadı.");

        var m = new ChatMessage { ConversationId = c.Id, SenderId = current.Id, Text = text, RefType = dto.RefType, RefId = dto.RefId };
        await msgDal.AddAsync(m);
        var refs = await ResolveRefs([m]);
        var result = ToDto(m, refs);
        c.LastMessageAt = m.CreatedAt;
        c.LastMessagePreview = Preview(result);
        await convDal.UpdateAsync(c);
        await notifier.MessageCreatedAsync([c.FarmerId, c.EngineerId], result);
        return new SuccessDataResult<ChatMessageDto>(result, "Mesaj gönderildi.");
    }

    public async Task<IDataResult<ChatReadDto>> MarkReadAsync(int conversationId)
    {
        var c = await convDal.GetAsync(x => x.Id == conversationId);
        if (c == null || (c.FarmerId != current.Id && c.EngineerId != current.Id)) return new ErrorDataResult<ChatReadDto>(Messages.NotFound);
        var now = DateTime.UtcNow;
        var count = await msgDal.Query().Where(m => m.ConversationId == conversationId && m.SenderId != current.Id && m.ReadAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(m => m.ReadAt, now));
        var read = new ChatReadDto(conversationId, current.Id, now, count);
        if (count > 0) await notifier.MessagesReadAsync(c.FarmerId == current.Id ? c.EngineerId : c.FarmerId, read);
        return new SuccessDataResult<ChatReadDto>(read);
    }

    public async Task<IDataResult<int>> GetUnreadCountAsync() => new SuccessDataResult<int>(await msgDal.Query()
        .CountAsync(m => m.SenderId != current.Id && m.ReadAt == null && (m.Conversation!.FarmerId == current.Id || m.Conversation.EngineerId == current.Id)));

    public async Task<IDataResult<ChatShareablesDto>> GetShareablesAsync(int conversationId)
    {
        var c = await convDal.GetAsync(x => x.Id == conversationId);
        if (c == null || (c.FarmerId != current.Id && c.EngineerId != current.Id)) return new ErrorDataResult<ChatShareablesDto>(Messages.NotFound);
        if (current.IsEngineer && !await access.CanSeeAsync(c.FarmerId))
            return new SuccessDataResult<ChatShareablesDto>(new ChatShareablesDto(new(), new(), new()));
        var fields = await fieldDal.Query().Where(f => f.UserId == c.FarmerId).OrderBy(f => f.Name).ToListAsync();
        var rxs = await RxQuery(c).OrderByDescending(p => p.Id).Take(30).ToListAsync();
        var ais = await aiDal.Query().Where(a => a.UserId == c.FarmerId).OrderByDescending(a => a.Id).Take(30).ToListAsync();
        return new SuccessDataResult<ChatShareablesDto>(new ChatShareablesDto(
            fields.Select(FieldRef).ToList(), rxs.Select(RxRef).ToList(), ais.Select(AiRef).ToList()));
    }

    // Çiftçi taslak reçeteleri görmez; mühendis görür.
    private IQueryable<Prescription> RxQuery(Conversation c) => rxDal.Query().Include(p => p.Field)
        .Where(p => p.Field!.UserId == c.FarmerId && (current.IsEngineer || p.Status != PrescriptionStatus.Taslak));

    private async Task<bool> RefAllowed(Conversation c, ChatRefType type, int id) => await access.CanSeeAsync(c.FarmerId) && type switch
    {
        ChatRefType.Arazi => await fieldDal.Query().AnyAsync(f => f.Id == id && f.UserId == c.FarmerId),
        ChatRefType.Recete => await RxQuery(c).AnyAsync(p => p.Id == id),
        ChatRefType.Teshis => await aiDal.Query().AnyAsync(a => a.Id == id && a.UserId == c.FarmerId),
        _ => false
    };

    private static ChatRefDto FieldRef(Field f) => new(ChatRefType.Arazi, f.Id, f.Name, $"{f.Crop} · {f.AreaDecare:0.#} da");
    private static ChatRefDto RxRef(Prescription p) => new(ChatRefType.Recete, p.Id,
        $"Reçete #{p.Id}{(string.IsNullOrEmpty(p.Target) ? "" : " · " + p.Target)}", $"{p.Field?.Name} · {StatusText(p.Status)}");
    private static ChatRefDto AiRef(AiAnalysis a) => new(ChatRefType.Teshis, a.Id, a.TopDiagnosis, $"{a.Crop} · %{a.Confidence * 100:0} olasılık");

    private static string StatusText(PrescriptionStatus s) => s switch
    {
        PrescriptionStatus.Taslak => "Taslak", PrescriptionStatus.Onaylandi => "Onaylandı", PrescriptionStatus.KismenUygulandi => "Kısmen uygulandı",
        PrescriptionStatus.Tamamlandi => "Tamamlandı", PrescriptionStatus.SuresiDoldu => "Süresi doldu", _ => "İptal edildi"
    };

    private async Task<Dictionary<(ChatRefType, int), ChatRefDto>> ResolveRefs(IReadOnlyCollection<ChatMessage> msgs)
    {
        var d = new Dictionary<(ChatRefType, int), ChatRefDto>();
        List<int> Ids(ChatRefType t) => msgs.Where(m => m.RefType == t && m.RefId != null).Select(m => m.RefId!.Value).Distinct().ToList();
        var f = Ids(ChatRefType.Arazi); var r = Ids(ChatRefType.Recete); var a = Ids(ChatRefType.Teshis);
        if (f.Count > 0) foreach (var x in await fieldDal.Query().Where(x => f.Contains(x.Id)).ToListAsync()) d[(ChatRefType.Arazi, x.Id)] = FieldRef(x);
        if (r.Count > 0) foreach (var x in await rxDal.Query().Include(p => p.Field).Where(x => r.Contains(x.Id)).ToListAsync()) d[(ChatRefType.Recete, x.Id)] = RxRef(x);
        if (a.Count > 0) foreach (var x in await aiDal.Query().Where(x => a.Contains(x.Id)).ToListAsync()) d[(ChatRefType.Teshis, x.Id)] = AiRef(x);
        return d;
    }

    private static ChatMessageDto ToDto(ChatMessage m, Dictionary<(ChatRefType, int), ChatRefDto> refs)
    {
        ChatRefDto? r = null;
        if (m.RefType is ChatRefType t && m.RefId is int id)
            r = refs.TryGetValue((t, id), out var found) ? found : new ChatRefDto(t, id, "Silinmiş kayıt", null);
        return new ChatMessageDto(m.Id, m.ConversationId, m.SenderId, m.Text, r, m.CreatedAt, m.ReadAt);
    }

    private static string Preview(ChatMessageDto m)
    {
        var s = m.Text ?? (m.Ref == null ? "" : m.Ref.Type switch
        {
            ChatRefType.Arazi => "📍 Arazi: ", ChatRefType.Recete => "📋 ", _ => "🔍 Teşhis: "
        } + m.Ref.Title);
        return s.Length > 140 ? s[..137] + "…" : s;
    }
}
