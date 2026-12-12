using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Business.Mapping;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Concrete;

public class CommunityManager(ICommunityPostDal postDal, ICommunityReplyDal replyDal, ICurrentUser current) : ICommunityService
{
    private IQueryable<CommunityPost> Posts() => postDal.Query().Include(p => p.User).Include(p => p.Replies).ThenInclude(r => r.User);

    public async Task<IDataResult<List<PostDto>>> GetFeedAsync(string? crop, string? district)
    {
        var q = Posts();
        if (!string.IsNullOrWhiteSpace(crop)) q = q.Where(p => p.Crop == crop);
        if (!string.IsNullOrWhiteSpace(district)) q = q.Where(p => p.District == district);
        var list = (await q.ToListAsync()).Select(p => p.ToDto())
            .OrderByDescending(p => p.HasEngineerAnswer).ThenByDescending(p => p.CreatedAt).ToList();
        return new SuccessDataResult<List<PostDto>>(list);
    }

    public async Task<IDataResult<PostDto>> CreatePostAsync(PostCreateDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Content)) return new ErrorDataResult<PostDto>("Paylaşım metni boş olamaz.");
        var p = await postDal.AddAsync(new CommunityPost { UserId = current.Id, Content = dto.Content, Crop = dto.Crop, District = dto.District, PhotoUrl = dto.PhotoUrl });
        return new SuccessDataResult<PostDto>((await Posts().FirstAsync(x => x.Id == p.Id)).ToDto(), Messages.PostShared);
    }

    public async Task<IDataResult<PostDto>> ReplyAsync(int postId, ReplyCreateDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Content)) return new ErrorDataResult<PostDto>("Yanıt boş olamaz.");
        if (await postDal.CountAsync(p => p.Id == postId) == 0) return new ErrorDataResult<PostDto>(Messages.NotFound);
        await replyDal.AddAsync(new CommunityReply { PostId = postId, UserId = current.Id, Content = dto.Content, IsEngineerApproved = current.IsEngineer });
        return new SuccessDataResult<PostDto>((await Posts().FirstAsync(x => x.Id == postId)).ToDto());
    }
}
