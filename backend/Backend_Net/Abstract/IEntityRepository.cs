using Backend_Net.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Text;
using System.Threading.Tasks;

namespace Backend_Net.Abstract
{

    /// <summary>
    /// Generic repository interface for all entities
    /// </summary>
    /// <typeparam name="T"></typeparam>
    public interface IEntitiesRepository<T> where T : class
    {
        void Add(T entity);
        void AddRange(IEnumerable<T> entities);
        Task AddRangeAsync(IEnumerable<T> entities);

        void Remove(T entity);
        void RemoveRange(IEnumerable<T> entities);
        void Update(T entity);
        int SaveChanges();
        T Get(int? id);
        T Get(long? id);
        T Get(long? idOne, long? idTwo);
        T Get(string id);
        T Get(Expression<Func<T, bool>> where);
        T Get<TIncludeField>(Expression<Func<T, bool>> where,
            Expression<Func<T, ICollection<TIncludeField>>> include);
        T Get<TIncludeField>(Expression<Func<T, bool>> where,
            Expression<Func<T, TIncludeField>> include);
        IQueryable<T> GetAll();
        IQueryable<T> GetAllQueryable();
        IQueryable<T> GetAll<TIncludeField>(Expression<Func<T, ICollection<TIncludeField>>> include);
        IQueryable<T> GetAll<TIncludeField>(Expression<Func<T, TIncludeField>> include);
        IQueryable<T> GetAll<TSortField>(Expression<Func<T, TSortField>> orderBy, bool ascending);
        IQueryable<T> GetAll<TIncludeField, TSortField>(
            Expression<Func<T, ICollection<TIncludeField>>> include,
            Expression<Func<T, TSortField>> orderBy, bool ascending);
        IQueryable<T> GetAll<TIncludeField, TSortField>(
            Expression<Func<T, TIncludeField>> include,
            Expression<Func<T, TSortField>> orderBy, bool ascending);

        IQueryable<T> GetSome<TIncludeField>(Expression<Func<T, bool>> where,
            Expression<Func<T, ICollection<TIncludeField>>> include);
        IQueryable<T> GetSome<TIncludeField>(Expression<Func<T, bool>> where,
            Expression<Func<T, TIncludeField>> include);
        IQueryable<T> GetSome<TSortField>(
            Expression<Func<T, bool>> where, Expression<Func<T, TSortField>> orderBy, bool ascending);
        IQueryable<T> GetSome<TIncludeField, TSortField>(
            Expression<Func<T, bool>> where, Expression<Func<T, ICollection<TIncludeField>>> include,
            Expression<Func<T, TSortField>> orderBy, bool ascending);
        IQueryable<T> GetSome<TIncludeField, TSortField>(
            Expression<Func<T, bool>> where, Expression<Func<T, TIncludeField>> include,
            Expression<Func<T, TSortField>> orderBy, bool ascending);
        //Task GetByCondition(Func<object, bool> value);
        // TTarget Map<TSource, TTarget>(TSource source);


        /// <summary>
        /// Method for getting employees in a department
        /// </summary>
        /// 
        //Department GetWithEmployees(int id);

        // Async Methods
        Task AddAsync(T entity);
        Task<T> GetAsync(int? id);
        Task<T> GetAsync(long? id);
        Task<T> GetAsync(string id);
        Task<T> GetAsync(Expression<Func<T, bool>> predicate);
        Task<int> CountAsync();

        // Calendar GetEvents
        //Task<List<T>> GetAsync(
        //  Expression<Func<T, bool>> filter = null,
        //  string includeProperties = "");

        Task<List<T>> GetAllAsync();
        Task UpdateAsync(T entity);
        Task RemoveAsync(T entity);
        Task<int> SaveChangesAsync();


        //// For TimeController 
        //Task<TimeEntry?> GetTodayEntryAsync(int employeeId, DateTime today);

        //Task<TimeEntry?> GetActiveTodayEntryAsync(int employeeId, DateTime today);

        ////Employee
        //Task<Employee?> GetByUserIdAsync(int userId);



        ////ExpenseClaims

        //Task<ExpenseClaim?> GetByIdWithEmployeeAsync(int id);

        //Task<TimeEntry> GetWithProjectAsync(int id);

        Task<bool> ExistsAsync(int id);
        bool Any(Expression<Func<T, bool>> predicate);
    }
}
