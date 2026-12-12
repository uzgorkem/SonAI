using SonAI.Entities.DTOs;

namespace SonAI.Business.AI;

/// <summary>Modül 7: Görsel hastalık analizi. Gerçek bir görsel API'ye geçmek için
/// bu arayüzü uygulayan yeni bir sınıf yazıp DI kaydını değiştirmek yeterli.</summary>
public interface IDiseaseAnalyzer
{
    string ProviderName { get; }
    Task<List<AiCandidateDto>> AnalyzeAsync(string crop, string? symptoms, string? photoUrl);
}
