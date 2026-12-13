using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Business.AI;
using SonAI.Business.Constants;
using SonAI.Business.Mapping;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Concrete;

public class AiAnalysisManager(IAiAnalysisDal aiDal, IDiseaseAnalyzer analyzer, ICurrentUser current, IFarmerAccessService access) : IAiAnalysisService
{
    private IQueryable<AiAnalysis> Visible() => aiDal.Query().Include(a => a.User).Include(a => a.Field)
        .Where(a => a.UserId == current.Id || access.LinkedFarmerIds().Contains(a.UserId));

    public async Task<IDataResult<AiAnalysisDto>> AnalyzeAsync(AiAnalyzeDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Crop)) return new ErrorDataResult<AiAnalysisDto>("Ürün seçiniz.");
        var candidates = await analyzer.AnalyzeAsync(dto.Crop, dto.Symptoms, dto.PhotoUrl);
        var top = candidates.First();
        var entity = await aiDal.AddAsync(new AiAnalysis
        {
            UserId = current.Id, FieldId = dto.FieldId, Crop = dto.Crop, Symptoms = dto.Symptoms, PhotoUrl = dto.PhotoUrl,
            TopDiagnosis = top.Name, Confidence = top.Confidence, ResultJson = Mappers.SerializeCandidates(candidates), Provider = analyzer.ProviderName
        });
        return await GetByIdAsync(entity.Id);
    }

    public async Task<IDataResult<List<AiAnalysisDto>>> GetListAsync() =>
        new SuccessDataResult<List<AiAnalysisDto>>((await Visible().OrderByDescending(a => a.CreatedAt).ToListAsync()).Select(a => a.ToDto()).ToList());

    public async Task<IDataResult<AiAnalysisDto>> GetByIdAsync(int id)
    {
        var a = await Visible().FirstOrDefaultAsync(x => x.Id == id);
        return a == null ? new ErrorDataResult<AiAnalysisDto>(Messages.NotFound) : new SuccessDataResult<AiAnalysisDto>(a.ToDto());
    }
}
