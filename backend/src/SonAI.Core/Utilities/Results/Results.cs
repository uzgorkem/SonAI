namespace SonAI.Core.Utilities.Results;

public interface IResult
{
    bool Success { get; }
    string? Message { get; }
}

public interface IDataResult<out T> : IResult
{
    T? Data { get; }
}

public class Result : IResult
{
    public Result(bool success, string? message = null) { Success = success; Message = message; }
    public bool Success { get; }
    public string? Message { get; }
}

public class DataResult<T> : Result, IDataResult<T>
{
    public DataResult(T? data, bool success, string? message = null) : base(success, message) { Data = data; }
    public T? Data { get; }
}

public class SuccessResult : Result { public SuccessResult(string? message = null) : base(true, message) { } }
public class ErrorResult : Result { public ErrorResult(string? message = null) : base(false, message) { } }
public class SuccessDataResult<T> : DataResult<T> { public SuccessDataResult(T data, string? message = null) : base(data, true, message) { } }
public class ErrorDataResult<T> : DataResult<T> { public ErrorDataResult(string? message = null, T? data = default) : base(data, false, message) { } }
