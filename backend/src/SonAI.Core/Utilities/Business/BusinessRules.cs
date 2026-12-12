using SonAI.Core.Utilities.Results;

namespace SonAI.Core.Utilities.Business;

/// <summary>Birden fazla iş kuralını çalıştırır, ilk hatayı döner.</summary>
public static class BusinessRules
{
    public static IResult? Run(params IResult[] rules) => rules.FirstOrDefault(r => !r.Success);
}
