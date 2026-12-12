using System.Linq.Expressions;
using SonAI.Core.Entities;

namespace SonAI.Core.DataAccess;

/// <summary>Tüm entity'ler için ortak CRUD sözleşmesi.</summary>
public interface IEntityRepository<T> where T : class, IEntity, new()
{
    Task<T?> GetAsync(Expression<Func<T, bool>> filter, params Expression<Func<T, object?>>[] includes);
    Task<List<T>> GetListAsync(Expression<Func<T, bool>>? filter = null, params Expression<Func<T, object?>>[] includes);
    Task<int> CountAsync(Expression<Func<T, bool>>? filter = null);
    Task<T> AddAsync(T entity);
    Task<T> UpdateAsync(T entity);
    Task DeleteAsync(T entity);
    IQueryable<T> Query();
}
