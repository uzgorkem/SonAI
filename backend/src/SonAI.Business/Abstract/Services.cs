using SonAI.Core.Utilities.Results;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Abstract;

public interface IAuthService
{
    Task<IDataResult<AuthResultDto>> LoginAsync(LoginDto dto);
    Task<IDataResult<AuthResultDto>> DemoLoginAsync(DemoLoginDto dto);
    Task<IDataResult<AuthResultDto>> RegisterAsync(RegisterDto dto);
    Task<IDataResult<List<UserDto>>> GetDemoUsersAsync();
}

public interface IUserService
{
    Task<IDataResult<UserDto>> GetMeAsync();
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
    Task<IDataResult<DashboardDto>> GetEngineerDashboardAsync();
}
