using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Business.Mapping;
using SonAI.Business.Security;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Concrete;

public class AuthManager(IUserDal userDal, ITokenHelper tokenHelper) : IAuthService
{
    public async Task<IDataResult<AuthResultDto>> LoginAsync(LoginDto dto)
    {
        var user = await userDal.GetAsync(u => u.Email == dto.Email.Trim().ToLower());
        if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            return new ErrorDataResult<AuthResultDto>(Messages.InvalidLogin);
        return Token(user);
    }

    /// <summary>Demo/test için tek tıkla rol geçişi: şifresiz giriş. Üretimde kapatılmalı (appsettings: Demo:Enabled).</summary>
    public async Task<IDataResult<AuthResultDto>> DemoLoginAsync(DemoLoginDto dto)
    {
        var user = dto.UserId is int id
            ? await userDal.GetAsync(u => u.Id == id && u.Role == dto.Role)
            : (await userDal.GetListAsync(u => u.Role == dto.Role)).OrderBy(u => u.Id).FirstOrDefault();
        return user == null ? new ErrorDataResult<AuthResultDto>(Messages.NotFound) : Token(user);
    }

    public async Task<IDataResult<AuthResultDto>> RegisterAsync(RegisterDto dto)
    {
        var email = dto.Email.Trim().ToLower();
        if (await userDal.CountAsync(u => u.Email == email) > 0) return new ErrorDataResult<AuthResultDto>(Messages.EmailExists);
        var user = await userDal.AddAsync(new User
        {
            FullName = dto.FullName, Email = email, PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = UserRole.Farmer, Phone = dto.Phone, Village = dto.Village, District = dto.District
        });
        return Token(user);
    }

    public async Task<IDataResult<List<UserDto>>> GetDemoUsersAsync() =>
        new SuccessDataResult<List<UserDto>>((await userDal.GetListAsync()).OrderBy(u => u.Role).ThenBy(u => u.Id).Select(u => u.ToDto()).ToList());

    private IDataResult<AuthResultDto> Token(User user)
    {
        var (token, exp) = tokenHelper.CreateToken(user);
        return new SuccessDataResult<AuthResultDto>(new AuthResultDto(token, exp, user.ToDto()));
    }
}
