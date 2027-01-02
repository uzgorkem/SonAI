using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Business.Mapping;
using SonAI.Business.Security;
using SonAI.Business.ValidationRules;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.Core.Utilities.Storage;
using SonAI.Core.Utilities.Validation;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Concrete;

public class AuthManager(IUserDal userDal, ITokenHelper tokenHelper, RegisterValidator validator, IFileStorage storage, ICurrentUser current) : IAuthService
{
    public const long MaxDiplomaBytes = 5 * 1024 * 1024;
    private static readonly Dictionary<string, (string Mime, byte[][] Magic)> DiplomaTypes = new()
    {
        [".pdf"] = ("application/pdf", new[] { "%PDF"u8.ToArray() }),
        [".jpg"] = ("image/jpeg", new[] { new byte[] { 0xFF, 0xD8, 0xFF } }),
        [".jpeg"] = ("image/jpeg", new[] { new byte[] { 0xFF, 0xD8, 0xFF } }),
        [".png"] = ("image/png", new[] { new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A } }),
    };

    /// <summary>Giriş: telefon numarası veya e-posta + şifre.</summary>
    public async Task<IDataResult<AuthResultDto>> LoginAsync(LoginDto dto)
    {
        var id = (dto.Identifier ?? "").Trim();
        var phone = PhoneNumber.Normalize(id);
        var email = id.ToLowerInvariant();
        var user = id.Contains('@')
            ? await userDal.GetAsync(u => u.Email == email)
            : phone == null ? null : await userDal.GetAsync(u => u.Phone == phone);
        if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password ?? "", user.PasswordHash))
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

    /// <summary>Rol bazlı kayıt. Mühendis: firma, T.C. kimlik (algoritma kontrolü) ve diploma (PDF/JPG/PNG, en çok 5 MB) zorunlu.</summary>
    public async Task<IDataResult<AuthResultDto>> RegisterAsync(RegisterDto dto, UploadedFile? diploma)
    {
        var v = ValidationTool.Validate(validator, dto);
        if (!v.Success) return new ErrorDataResult<AuthResultDto>(v.Message);

        var phone = PhoneNumber.Normalize(dto.Phone)!;
        var email = string.IsNullOrWhiteSpace(dto.Email) ? null : dto.Email.Trim().ToLowerInvariant();
        if (await userDal.CountAsync(u => u.Phone == phone) > 0) return new ErrorDataResult<AuthResultDto>("Bu telefon numarası ile kayıtlı bir hesap var.");
        if (email != null && await userDal.CountAsync(u => u.Email == email) > 0) return new ErrorDataResult<AuthResultDto>(Messages.EmailExists);

        var engineer = dto.Role == UserRole.Engineer;
        string? diplomaPath = null;
        if (engineer)
        {
            if (await userDal.CountAsync(u => u.NationalId == dto.NationalId) > 0) return new ErrorDataResult<AuthResultDto>("Bu T.C. kimlik numarası ile kayıtlı bir hesap var.");
            var check = await CheckDiploma(diploma);
            if (check.Error != null) return new ErrorDataResult<AuthResultDto>(check.Error);
            await using var s = diploma!.OpenRead();
            diplomaPath = await storage.SavePrivateAsync(s, "diplomas", check.Ext!);
        }

        var first = Title(dto.FirstName); var last = Title(dto.LastName);
        var user = await userDal.AddAsync(new User
        {
            FirstName = first, LastName = last, FullName = $"{first} {last}", Email = email, Phone = phone,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password), Role = dto.Role,
            District = dto.District?.Trim(), Village = dto.Village?.Trim(),
            CompanyName = engineer ? dto.CompanyName!.Trim() : null, NationalId = engineer ? dto.NationalId : null,
            DiplomaPath = diplomaPath, DiplomaFileName = engineer ? Path.GetFileName(diploma!.FileName) : null
        });
        return Token(user, "Hesabınız oluşturuldu.");
    }

    public async Task<IDataResult<(Stream Content, string FileName, string ContentType)>> GetDiplomaAsync(int userId)
    {
        if (userId != current.Id) return new ErrorDataResult<(Stream, string, string)>(Messages.Forbidden);
        var u = await userDal.GetAsync(x => x.Id == userId);
        if (u?.DiplomaPath == null) return new ErrorDataResult<(Stream, string, string)>(Messages.NotFound);
        var stream = storage.OpenPrivate(u.DiplomaPath);
        if (stream == null) return new ErrorDataResult<(Stream, string, string)>(Messages.NotFound);
        var ext = Path.GetExtension(u.DiplomaPath).ToLowerInvariant();
        return new SuccessDataResult<(Stream, string, string)>((stream, u.DiplomaFileName ?? "diploma" + ext, DiplomaTypes.GetValueOrDefault(ext).Mime ?? "application/octet-stream"));
    }

    /// <summary>Uzantı + boyut + dosya imzası (magic bytes) kontrolü: uzantısı değiştirilmiş dosyalar reddedilir.</summary>
    private static async Task<(string? Error, string? Ext)> CheckDiploma(UploadedFile? f)
    {
        if (f == null || f.Length == 0) return ("Mühendislik diploması yüklenmesi zorunludur.", null);
        if (f.Length > MaxDiplomaBytes) return ("Diploma dosyası en fazla 5 MB olabilir.", null);
        var ext = Path.GetExtension(f.FileName).ToLowerInvariant();
        if (!DiplomaTypes.TryGetValue(ext, out var t)) return ("Diploma PDF, JPG veya PNG formatında olmalıdır.", null);
        var head = new byte[8];
        await using var s = f.OpenRead();
        var read = await s.ReadAtLeastAsync(head, head.Length, throwOnEndOfStream: false);
        if (!t.Magic.Any(m => read >= m.Length && head.AsSpan(0, m.Length).SequenceEqual(m)))
            return ("Diploma dosyası okunamadı veya içeriği uzantısıyla uyuşmuyor.", null);
        return (null, ext == ".jpeg" ? ".jpg" : ext);
    }

    private static string Title(string s)
    {
        var tr = System.Globalization.CultureInfo.GetCultureInfo("tr-TR");
        return string.Join(' ', s.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Select(w => w[..1].ToUpper(tr) + w[1..].ToLower(tr)));
    }

    public async Task<IDataResult<List<UserDto>>> GetDemoUsersAsync() =>
        new SuccessDataResult<List<UserDto>>((await userDal.GetListAsync(u => u.Email != null && u.Email.EndsWith("@sonai.app")))
            .OrderBy(u => u.Role).ThenBy(u => u.Id).Select(u => u.ToDto()).ToList());

    private IDataResult<AuthResultDto> Token(User user, string? message = null)
    {
        var (token, exp) = tokenHelper.CreateToken(user);
        return new SuccessDataResult<AuthResultDto>(new AuthResultDto(token, exp, user.ToDto(includePrivate: true)), message);
    }
}
