using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Business.Mapping;
using SonAI.Business.ValidationRules;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Concrete;

public class QuestionManager(IQuestionDal questionDal, IFieldDal fieldDal, IAiAnalysisDal aiDal, ICurrentUser current, IFarmerAccessService access, QuestionCreateValidator validator) : IQuestionService
{
    private IQueryable<Question> Visible() => questionDal.Query()
        .Include(q => q.User).Include(q => q.Field).Include(q => q.AiAnalysis).Include(q => q.AnsweredBy)
        .Where(q => q.UserId == current.Id || access.LinkedFarmerIds().Contains(q.UserId));

    public async Task<IDataResult<List<QuestionDto>>> GetListAsync()
    {
        var list = await Visible().OrderBy(q => q.Status).ThenByDescending(q => q.CreatedAt).ToListAsync();
        return new SuccessDataResult<List<QuestionDto>>(list.Select(q => q.ToDto()).ToList());
    }

    public async Task<IDataResult<QuestionDto>> CreateAsync(QuestionCreateDto dto)
    {
        var v = ValidationTool.Validate(validator, dto);
        if (!v.Success) return new ErrorDataResult<QuestionDto>(v.Message);
        if (dto.FieldId is int fid && await fieldDal.CountAsync(f => f.Id == fid && f.UserId == current.Id) == 0)
            return new ErrorDataResult<QuestionDto>(Messages.Forbidden);
        if (dto.AiAnalysisId is int aid && await aiDal.CountAsync(a => a.Id == aid && a.UserId == current.Id) == 0)
            return new ErrorDataResult<QuestionDto>(Messages.Forbidden);

        var q = await questionDal.AddAsync(new Question
        { UserId = current.Id, FieldId = dto.FieldId, AiAnalysisId = dto.AiAnalysisId, Title = dto.Title, Body = dto.Body, PhotoUrl = dto.PhotoUrl });
        var saved = await Visible().FirstAsync(x => x.Id == q.Id);
        return new SuccessDataResult<QuestionDto>(saved.ToDto(), Messages.QuestionSent);
    }

    public async Task<IDataResult<QuestionDto>> AnswerAsync(int id, QuestionAnswerDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Answer)) return new ErrorDataResult<QuestionDto>("Yanıt boş olamaz.");
        var q = await questionDal.GetAsync(x => x.Id == id);
        if (q == null) return new ErrorDataResult<QuestionDto>(Messages.NotFound);
        q.Answer = dto.Answer; q.Status = QuestionStatus.Yanitlandi; q.AnsweredById = current.Id; q.AnsweredAt = DateTime.UtcNow;
        await questionDal.UpdateAsync(q);
        var saved = await Visible().FirstAsync(x => x.Id == id);
        return new SuccessDataResult<QuestionDto>(saved.ToDto(), Messages.QuestionAnswered);
    }
}
