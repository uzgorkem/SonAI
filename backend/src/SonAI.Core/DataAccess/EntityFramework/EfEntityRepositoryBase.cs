using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using SonAI.Core.Entities;

namespace SonAI.Core.DataAccess.EntityFramework;

/// <summary>EF Core ile çalışan generic repository. Yeni bir Dal sınıfı sadece bundan kalıtım alır.</summary>
public class EfEntityRepositoryBase<TEntity, TContext> : IEntityRepository<TEntity>
    where TEntity : class, IEntity, new()
    where TContext : DbContext
{
    protected readonly TContext Context;

    public EfEntityRepositoryBase(TContext context) => Context = context;

    protected DbSet<TEntity> Set => Context.Set<TEntity>();

    private IQueryable<TEntity> WithIncludes(params Expression<Func<TEntity, object?>>[] includes)
    {
        IQueryable<TEntity> q = Set;
        foreach (var include in includes) q = q.Include(include);
        return q;
    }

    public Task<TEntity?> GetAsync(Expression<Func<TEntity, bool>> filter, params Expression<Func<TEntity, object?>>[] includes)
        => WithIncludes(includes).FirstOrDefaultAsync(filter);

    public Task<List<TEntity>> GetListAsync(Expression<Func<TEntity, bool>>? filter = null, params Expression<Func<TEntity, object?>>[] includes)
    {
        var q = WithIncludes(includes);
        if (filter != null) q = q.Where(filter);
        return q.ToListAsync();
    }

    public Task<int> CountAsync(Expression<Func<TEntity, bool>>? filter = null)
        => filter == null ? Set.CountAsync() : Set.CountAsync(filter);

    public async Task<TEntity> AddAsync(TEntity entity)
    {
        await Set.AddAsync(entity);
        await Context.SaveChangesAsync();
        return entity;
    }

    public async Task<TEntity> UpdateAsync(TEntity entity)
    {
        Set.Update(entity);
        await Context.SaveChangesAsync();
        return entity;
    }

    public async Task DeleteAsync(TEntity entity)
    {
        Set.Remove(entity);
        await Context.SaveChangesAsync();
    }

    public IQueryable<TEntity> Query() => Set.AsQueryable();
}
