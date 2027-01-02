using SonAI.Core.Utilities.Results;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Abstract;

public interface IAuthService
{
    Task<IDataResult<AuthResultDto>> LoginAsync(LoginDto dto);
    Task<IDataResult<AuthResultDto>> DemoLoginAsync(DemoLoginDto dto);
    Task<IDataResult<AuthResultDto>> RegisterAsync(RegisterDto dto, SonAI.Core.Utilities.Storage.UploadedFile? diploma);
    /// <summary>Diploma dosyası: yalnızca sahibi görebilir.</summary>
    Task<IDataResult<(Stream Content, string FileName, string ContentType)>> GetDiplomaAsync(int userId);
    Task<IDataResult<List<UserDto>>> GetDemoUsersAsync();
}

public interface IUserService
{
    Task<IDataResult<UserDto>> GetMeAsync();
    /// <summary>Arayüz dilini kaydeder (tr, en, de).</summary>
    Task<IResult> SetLanguageAsync(string language);
    Task<IDataResult<List<FarmerSummaryDto>>> GetFarmersAsync();
}

public interface IFieldService
{
    Task<IDataResult<List<FieldDto>>> GetListAsync();
    Task<IDataResult<FieldDto>> GetByIdAsync(int id);
    Task<IDataResult<FieldDto>> AddAsync(FieldUpsertDto dto);
    Task<IDataResult<FieldDto>> UpdateAsync(int id, FieldUpsertDto dto);
    Task<IResult> DeleteAsync(int id);
    Task<IResult> AppendNoteAsync(int id, string text);
}

public interface IFieldActivityService
{
    Task<IDataResult<List<ActivityDto>>> GetByFieldAsync(int fieldId);
    Task<IDataResult<ActivityDto>> AddAsync(int fieldId, ActivityCreateDto dto);
    Task<IResult> DeleteAsync(int id);
    Task<IDataResult<ActivityDto>> UpdateAsync(int id, ActivityCreateDto dto);
    Task<IDataResult<ActivityDto>> ReviewAsync(int id, ActivityReviewDto dto);
}

public interface IAlertService
{
    Task<IDataResult<List<AlertDto>>> GetActiveAsync();
    Task<IDataResult<AlertDto>> CreateAsync(AlertCreateDto dto);
    Task<IResult> DeleteAsync(int id);
}

public interface IDiseaseGuideService
{
    Task<IDataResult<List<DiseaseGuideDto>>> GetListAsync(string? crop);
}

public interface IAiAnalysisService
{
    Task<IDataResult<AiAnalysisDto>> AnalyzeAsync(AiAnalyzeDto dto);
    Task<IDataResult<List<AiAnalysisDto>>> GetListAsync();
    Task<IDataResult<AiAnalysisDto>> GetByIdAsync(int id);
}

public interface IQuestionService
{
    Task<IDataResult<List<QuestionDto>>> GetListAsync();
    Task<IDataResult<QuestionDto>> CreateAsync(QuestionCreateDto dto);
    Task<IDataResult<QuestionDto>> AnswerAsync(int id, QuestionAnswerDto dto);
}

public interface ICommunityService
{
    Task<IDataResult<List<PostDto>>> GetFeedAsync(string? crop, string? district);
    Task<IDataResult<PostDto>> CreatePostAsync(PostCreateDto dto);
    Task<IDataResult<PostDto>> ReplyAsync(int postId, ReplyCreateDto dto);
}

public interface ICalculatorService
{
    Task<IDataResult<SeedlingCalcResult>> SeedlingsAsync(SeedlingCalcRequest r);
    IDataResult<FertilizerAreaResult> FertilizerByArea(FertilizerAreaRequest r);
    IDataResult<FertilizerNutrientResult> FertilizerByNutrient(FertilizerNutrientRequest r);
}

public interface IDashboardService
{
    Task<IDataResult<DashboardDto>> GetDashboardAsync();
}

public interface IProductService
{
    Task<IDataResult<List<ProductDto>>> GetListAsync(ProductType? type, bool includeInactive);
    Task<IDataResult<ProductDto>> GetByIdAsync(int id);
    Task<IDataResult<ProductDto>> AddAsync(ProductUpsertDto dto);
    Task<IDataResult<ProductDto>> UpdateAsync(int id, ProductUpsertDto dto);
    Task<IResult> DeleteAsync(int id);
}

public interface IStockService
{
    Task<IDataResult<List<StockDto>>> GetListAsync(int? userId);
    Task<IDataResult<StockDto>> AddAsync(StockCreateDto dto);
    Task<IDataResult<StockDto>> UpdateQuantityAsync(int id, decimal quantity);
    Task<IResult> DeleteAsync(int id);
}

public interface IPrescriptionService
{
    Task<IDataResult<List<PrescriptionDto>>> GetListAsync(PrescriptionStatus? status, int? fieldId);
    Task<IDataResult<PrescriptionDto>> GetByIdAsync(int id);
    Task<IDataResult<PrescriptionCheckResult>> CheckAsync(PrescriptionCreateDto dto);
    Task<IDataResult<PrescriptionDto>> CreateAsync(PrescriptionCreateDto dto);
    Task<IDataResult<PrescriptionDto>> ApproveAsync(int id);
    Task<IDataResult<PrescriptionDto>> CancelAsync(int id);
    Task<IResult> DeleteAsync(int id);
    Task<IDataResult<ApplicationResultDto>> AddApplicationAsync(int id, ApplicationCreateDto dto);
    Task<IDataResult<PhiStatusDto>> GetPhiStatusAsync(int fieldId);
    Task<IDataResult<ScorecardDto>> GetScorecardAsync(int fieldId);
}

public interface ITemplateService
{
    Task<IDataResult<List<TemplateDto>>> GetListAsync(string? crop);
    Task<IDataResult<TemplateDto>> CreateAsync(TemplateCreateDto dto);
    Task<IDataResult<TemplateDto>> CreateFromPrescriptionAsync(int prescriptionId, string name);
    Task<IResult> DeleteAsync(int id);
}

public interface IAuditService
{
    Task<IDataResult<List<AuditLogDto>>> GetListAsync(string? entity, int? entityId, int take);
}

public interface IActiveIngredientService
{
    Task<IDataResult<List<ActiveIngredientDto>>> GetListAsync();
    Task<IDataResult<ActiveIngredientDto>> AddAsync(ActiveIngredientUpsertDto dto);
    Task<IDataResult<ActiveIngredientDto>> UpdateAsync(int id, ActiveIngredientUpsertDto dto);
    Task<IResult> DeleteAsync(int id);
}

public interface IFieldCropService
{
    Task<IDataResult<List<FieldCropDto>>> GetListAsync(int? fieldId);
    Task<IDataResult<FieldCropDto>> AddAsync(FieldCropUpsertDto dto);
    Task<IDataResult<FieldCropDto>> UpdateAsync(int id, FieldCropUpsertDto dto);
    Task<IResult> DeleteAsync(int id);
}

/// <summary>Çiftçi ↔ mühendis canlı mesajlaşma. Mesajlar kalıcıdır; anlık iletim IChatNotifier ile yapılır.</summary>
public interface IChatService
{
    Task<IDataResult<List<ChatContactDto>>> GetContactsAsync();
    Task<IDataResult<List<ConversationDto>>> GetConversationsAsync();
    Task<IDataResult<ConversationDto>> GetConversationAsync(int id);
    Task<IDataResult<ConversationDto>> OpenAsync(int otherUserId);
    Task<IDataResult<List<ChatMessageDto>>> GetMessagesAsync(int conversationId, int? beforeId, int take);
    Task<IDataResult<ChatMessageDto>> SendAsync(int conversationId, ChatMessageSendDto dto);
    Task<IDataResult<ChatReadDto>> MarkReadAsync(int conversationId);
    Task<IDataResult<int>> GetUnreadCountAsync();
    Task<IDataResult<ChatShareablesDto>> GetShareablesAsync(int conversationId);
    /// <summary>Konuşmanın karşı tarafı; kullanıcı katılımcı değilse null.</summary>
    Task<int?> GetOtherParticipantAsync(int conversationId, int userId);
}

/// <summary>Anlık bildirim kanalı. İş katmanı SignalR'ı bilmez; WebAPI katmanı uygular.</summary>
public interface IChatNotifier
{
    Task MessageCreatedAsync(IEnumerable<int> userIds, ChatMessageDto message);
    Task MessagesReadAsync(int userId, ChatReadDto read);
    /// <summary>Genel olay (ör. "follow": takip isteği/onayı).</summary>
    Task NotifyAsync(int userId, string eventName, object payload);
}

/// <summary>Mühendisin hangi çiftçilerin verisini görebileceği. Tüm yöneticiler bu kapsamı kullanır.</summary>
public interface IFarmerAccessService
{
    /// <summary>Mühendis için onaylı bağlantısı olan çiftçiler; çiftçi için boş.</summary>
    IQueryable<int> LinkedFarmerIds();
    /// <summary>Kendisi ya da onaylı bağlantılı çiftçisi mi?</summary>
    Task<bool> CanSeeAsync(int ownerId);
}

/// <summary>Takip sistemi: çiftçi mühendisi takip etmek ister, mühendis onaylar/reddeder.</summary>
public interface IFollowService
{
    Task<IDataResult<List<EngineerCardDto>>> GetEngineersAsync();
    Task<IDataResult<List<FollowDto>>> GetMineAsync(FollowStatus? status);
    Task<IDataResult<FollowDto>> RequestAsync(FollowRequestDto dto);
    Task<IDataResult<FollowDto>> ApproveAsync(int id);
    Task<IDataResult<FollowDto>> RejectAsync(int id);
    /// <summary>Çiftçi takibi bırakır / isteği geri çeker; mühendis bağlantıyı kaldırır.</summary>
    Task<IResult> RemoveAsync(int id);
    Task<IDataResult<int>> GetPendingCountAsync();
}

/// <summary>Kategorili forum. Kategoriler: yönetici. Konu ve yanıt: çiftçi ve mühendis. Moderasyon: yönetici.</summary>
public interface IForumService
{
    Task<IDataResult<List<ForumCategoryDto>>> GetCategoriesAsync();
    Task<IDataResult<ForumCategoryDto>> AddCategoryAsync(ForumCategoryUpsertDto dto);
    Task<IDataResult<ForumCategoryDto>> UpdateCategoryAsync(int id, ForumCategoryUpsertDto dto);
    Task<IResult> DeleteCategoryAsync(int id);
    Task<IDataResult<ForumTopicPageDto>> GetTopicsAsync(int? categoryId, string? q, bool mine, int page);
    Task<IDataResult<ForumTopicDto>> GetTopicAsync(int id);
    Task<IDataResult<ForumTopicDto>> CreateTopicAsync(ForumTopicCreateDto dto);
    Task<IDataResult<ForumTopicDto>> UpdateTopicAsync(int id, ForumTopicUpdateDto dto);
    Task<IResult> DeleteTopicAsync(int id);
    Task<IDataResult<ForumTopicDto>> ModerateTopicAsync(int id, ForumModerateDto dto);
    Task<IDataResult<ForumTopicDto>> ReplyAsync(int topicId, ForumReplyUpsertDto dto);
    Task<IDataResult<ForumTopicDto>> UpdateReplyAsync(int replyId, ForumReplyUpsertDto dto);
    Task<IDataResult<ForumTopicDto>> DeleteReplyAsync(int replyId);
    Task<IDataResult<ForumTopicDto>> SetReplyHiddenAsync(int replyId, bool hidden);
    Task<IDataResult<ForumTopicDto>> ToggleAcceptAsync(int replyId);
}

public interface IAdminService
{
    Task<IDataResult<AdminStatsDto>> GetStatsAsync();
    Task<IDataResult<List<AdminUserDto>>> GetUsersAsync(string? q);
}

/// <summary>Takvim ve hatırlatıcılar (ekim, gübreleme, ilaçlama, reçete son günü, destek/sigorta tarihleri).</summary>
public interface ICalendarService
{
    Task<IDataResult<List<CalendarEventDto>>> GetAsync(DateOnly? from, DateOnly? to);
    Task<IDataResult<List<ReminderDto>>> GetRemindersAsync();
    Task<IDataResult<ReminderDto>> AddReminderAsync(ReminderUpsertDto dto);
    Task<IDataResult<ReminderDto>> UpdateReminderAsync(int id, ReminderUpsertDto dto);
    /// <summary>logActivity: arazili iş yapıldıysa arazinin uygulama geçmişine de kayıt düşer.</summary>
    Task<IDataResult<ReminderDto>> SetDoneAsync(int id, bool done, bool logActivity = false);
    Task<IResult> DeleteReminderAsync(int id);
}

/// <summary>Destek, hibe ve tarım sigortası programları; çiftçi için uygunluk ön kontrolü.</summary>
public interface ISupportProgramService
{
    Task<IDataResult<List<SupportProgramDto>>> GetListAsync(SupportKind? kind, bool includeInactive);
    Task<IDataResult<SupportProgramDto>> GetByIdAsync(int id);
    Task<IDataResult<SupportProgramDto>> AddAsync(SupportProgramUpsertDto dto);
    Task<IDataResult<SupportProgramDto>> UpdateAsync(int id, SupportProgramUpsertDto dto);
    Task<IResult> DeleteAsync(int id);
    Task<IDataResult<FarmProfileDto>> GetFarmProfileAsync();
    Task<IDataResult<FarmProfileDto>> SetFarmProfileAsync(FarmProfileDto dto);
}

/// <summary>Tarım sigortası (TARSİM) poliçeleri.</summary>
public interface IInsuranceService
{
    Task<IDataResult<InsuranceOverviewDto>> GetOverviewAsync();
    Task<IDataResult<InsurancePolicyDto>> AddAsync(InsurancePolicyUpsertDto dto);
    Task<IDataResult<InsurancePolicyDto>> UpdateAsync(int id, InsurancePolicyUpsertDto dto);
    Task<IResult> DeleteAsync(int id);
}

/// <summary>Telefon bildirimleri (Web Push) aboneliği.</summary>
public interface IPushService
{
    Task<IDataResult<PushKeyDto>> GetKeyAsync();
    Task<IDataResult<PushStatusDto>> SubscribeAsync(PushSubscribeDto dto);
    Task<IResult> UnsubscribeAsync(string endpoint);
    Task<IDataResult<PushStatusDto>> TestAsync();
}
