using FluentValidation;
using SonAI.Core.Utilities.Results;

namespace SonAI.Business.ValidationRules;

public static class ValidationTool
{
    public static IResult Validate<T>(IValidator<T> validator, T dto)
    {
        var r = validator.Validate(dto);
        return r.IsValid ? new SuccessResult() : new ErrorResult(string.Join(" ", r.Errors.Select(e => e.ErrorMessage)));
    }
}
