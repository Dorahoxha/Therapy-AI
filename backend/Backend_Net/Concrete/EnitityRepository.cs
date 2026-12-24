using Backend_Net.Context;
using Backend_Net.Abstract;
using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Text;
using System.Threading.Tasks;

namespace Backend_Net.Concrete
{
    public class EntitiesRepository<T> : IEntitiesRepository<T> where T : class, new()
    {
        protected IApplicationDbContext _context;
        protected DbSet<T> _table = null;
        private bool _disposed = false;
        public EntitiesRepository(IApplicationDbContext context)
        {
            _context = context;
            _table = _context.Set<T>();
        }


        public int Count => _table.Count();

        public virtual void Add(T entity)
        {
            _table.Add(entity);
            SaveChanges();
        }

        public virtual void AddRange(IEnumerable<T> entities)
        {
            _table.AddRange(entities);
            SaveChanges();
        }

        public virtual void Remove(T entity)
        {
            _table.Remove(entity);
            SaveChanges();
        }

        public virtual void RemoveRange(IEnumerable<T> entities)
        {
            _table.RemoveRange(entities);
            SaveChanges();
        }

        public T Get(int? id) => _table.Find(id);
        public T Get(long? idOne, long? idTwo) => _table.Find(idOne, idTwo);
        public T Get(string id) => _table.Find(id);

        public T Get(Expression<Func<T, bool>> where)
        => _table.FirstOrDefault(where);

        public T Get<TIncludeField>(Expression<Func<T, bool>> where, Expression<Func<T, ICollection<TIncludeField>>> include)
            => _table.Where(where).Include(include).FirstOrDefault();

        public T Get<TIncludeField>(Expression<Func<T, bool>> where, Expression<Func<T, TIncludeField>> include)
            => _table.Where(where).Include(include).FirstOrDefault();

        public virtual IQueryable<T> GetAll() => _table;

        public virtual IQueryable<T> GetAllQueryable() => _table;

        public IQueryable<T> GetAll<TIncludeField>(Expression<Func<T, ICollection<TIncludeField>>> include)
            => _table.Include(include);

        public IQueryable<T> GetAll<TIncludeField>(Expression<Func<T, TIncludeField>> include)
            => _table.Include(include);

        public IQueryable<T> GetAll<TSortField>(Expression<Func<T, TSortField>> orderBy, bool ascending)
            => ascending ? _table.OrderBy(orderBy) : _table.OrderByDescending(orderBy);

        public IQueryable<T> GetAll<TIncludeField, TSortField>(
            Expression<Func<T, ICollection<TIncludeField>>> include, Expression<Func<T, TSortField>> orderBy, bool ascending)
            => ascending ? _table.Include(include).OrderBy(orderBy) : _table.Include(include).OrderByDescending(orderBy);

        public IQueryable<T> GetAll<TIncludeField, TSortField>(
            Expression<Func<T, TIncludeField>> include, Expression<Func<T, TSortField>> orderBy, bool ascending)
            => ascending ? _table.Include(include).OrderBy(orderBy) : _table.Include(include).OrderByDescending(orderBy);

        public IQueryable<T> GetSome(Expression<Func<T, bool>> where) => _table.Where(where);


        public IQueryable<T> GetSome<TIncludeField>(Expression<Func<T, bool>> where, Expression<Func<T, ICollection<TIncludeField>>> include)
            => _table.Where(where).Include(include);

        public IQueryable<T> GetSome<TIncludeField>(Expression<Func<T, bool>> where, Expression<Func<T, TIncludeField>> include)
            => _table.Where(where).Include(include);

        public IQueryable<T> GetSome<TSortField>(
            Expression<Func<T, bool>> where, Expression<Func<T, TSortField>> orderBy, bool ascending)
            => ascending ? _table.Where(where).OrderBy(orderBy) : _table.Where(where).OrderByDescending(orderBy);

        public IQueryable<T> GetSome<TIncludeField, TSortField>(
            Expression<Func<T, bool>> where, Expression<Func<T, ICollection<TIncludeField>>> include,
            Expression<Func<T, TSortField>> orderBy, bool ascending)
            => ascending ?
            _table.Where(where).OrderBy(orderBy).Include(include) :
            _table.Where(where).OrderByDescending(orderBy).Include(include);

        public IQueryable<T> GetSome<TIncludeField, TSortField>(
            Expression<Func<T, bool>> where, Expression<Func<T, TIncludeField>> include,
            Expression<Func<T, TSortField>> orderBy, bool ascending)
            => ascending ?
            _table.Where(where).OrderBy(orderBy).Include(include) :
            _table.Where(where).OrderByDescending(orderBy).Include(include);

        public int SaveChanges()
        {
            var saved = false;
            var attempt = 0;
            int result = 0;
            while (!saved && attempt <= 3)
            {
                try
                {
                    // Attempt to save changes to the database
                    result = _context.SaveChanges();
                    saved = true;
                }
                catch (Exception ex)
                {
                    //Should handle intelligently
                    attempt++;
                    throw;
                }
            }
            return result;
        }
        //    public  TTarget Map<TSource, TTarget>(TSource source)
        //where TTarget : new()
        //    {
        //        TTarget target = new TTarget();
        //        var sourceProperties = typeof(TSource).GetProperties();
        //        var targetProperties = typeof(TTarget).GetProperties();

        //        foreach (var targetProp in targetProperties)
        //        {
        //            var sourceProp = sourceProperties.FirstOrDefault(p => p.Name == targetProp.Name
        //                                                                  && p.PropertyType == targetProp.PropertyType);
        //            if (sourceProp != null && sourceProp.CanRead && targetProp.CanWrite)
        //            {
        //                var value = sourceProp.GetValue(source);
        //                targetProp.SetValue(target, value);
        //            }
        //        }

        //        return target;
        //    }
        public virtual void Update(T entity)
        {
            _table.Update(entity);
            SaveChanges();
        }

        public T Get(long? id)
        {
            throw new NotImplementedException();
        }

        //public Task GetByCondition(Func<object, bool> value)
        //{
        //    throw new NotImplementedException();
        //}

        //  Async Get methods

        public async Task<T> GetAsync(int? id) => await _table.FindAsync(id);
        public async Task<T> GetAsync(long? id) => await _table.FindAsync(id);
        public async Task<T> GetAsync(string id) => await _table.FindAsync(id);
        public async Task<T> GetAsync(Expression<Func<T, bool>> predicate) => await _table.FirstOrDefaultAsync(predicate);
        public async Task<List<T>> GetAllAsync() => await _table.ToListAsync();
        public async Task<List<T>> GetAllAsync(Expression<Func<T, bool>> predicate) => await _table.Where(predicate).ToListAsync();

        public async Task UpdateAsync(T entity)
        {
            _table.Update(entity); // Marks entity as Modified
            await _context.SaveChangesAsync();
        }

        public async Task AddAsync(T entity)
        {
            await _table.AddAsync(entity);
            await SaveChangesAsync();
        }
        public async Task<int> CountAsync()
        {
            return await _table.CountAsync();


        }




        public async Task AddRangeAsync(IEnumerable<T> entities)
        {
            await _table.AddRangeAsync(entities);
            await SaveChangesAsync();
        }
        public async Task RemoveAsync(T entity)
        {
            _table.Remove(entity);
            await SaveChangesAsync();
        }

        //public async Task RemoveRangeAsync(IEnumerable<T> entities)
        //{
        //    _table.RemoveRange(entities);
        //    await SaveChangesAsync();
        //}
        public async Task<int> SaveChangesAsync()
        {
            var saved = false;
            var attempt = 0;
            int result = 0;
            while (!saved && attempt <= 3)
            {
                try
                {
                    result = await _context.SaveChangesAsync();
                    saved = true;
                }
                catch (Exception)
                {
                    attempt++;
                    throw;
                }
            }
            return result;
        }


        public async Task<IEnumerable<T>> GetAllWithIncludesAsync(params Expression<Func<T, object>>[] includes)
        {
            IQueryable<T> query = _table;

            foreach (var include in includes)
            {
                query = query.Include(include);
            }

            return await query.ToListAsync();
        }

        // Method Implementation for getting employees in a department  
        //public Department GetWithEmployees(int id)
        //{
        //    return _context.Set<Department>()
        //        .Include(d => d.EmployeeDepartments)
        //        .ThenInclude(ed => ed.Employee)
        //        .FirstOrDefault(d => d.DepartmentId == id);
        //}


        ////For TimeController 
        //public async Task<TimeEntry?> GetTodayEntryAsync(int employeeId, DateTime today)
        //{
        //    return await _context.Set<TimeEntry>()
        //        .Where(te => te.EmployeeId == employeeId &&
        //                     te.Date >= today &&
        //                     te.Date < today.AddDays(1) &&
        //                     !te.isDeleted)
        //        .FirstOrDefaultAsync();
        //}

        //public async Task<TimeEntry?> GetActiveTodayEntryAsync(int employeeId, DateTime today)
        //{
        //    return await _context.Set<TimeEntry>().Include(te => te.Breaks)
        //        .Where(te => te.EmployeeId == employeeId &&
        //                     te.Date >= today &&
        //                     te.Date < today.AddDays(1) &&
        //                     !te.isDeleted &&
        //                     te.ClockOut == null)
        //        .FirstOrDefaultAsync();
        //}

        ////Employee
        //public async Task<Employee?> GetByUserIdAsync(int userId)
        //{
        //    return await _context.Set<Employee>()
        //        .Include(e => e.ApplicationUser)
        //        .FirstOrDefaultAsync(e => e.UserId == userId && !e.isDeleted);
        //}



        //// Calendar/GetEvents for Get Async 
        //public async Task<List<T>> GetAsync(
        //  Expression<Func<T, bool>> filter = null,
        //  string includeProperties = "")
        //{
        //    IQueryable<T> query = _table;

        //    if (filter != null)
        //        query = query.Where(filter);

        //    foreach (var includeProperty in includeProperties.Split(new[] { ',' }, StringSplitOptions.RemoveEmptyEntries))
        //    {
        //        query = query.Include(includeProperty.Trim());
        //    }

        //    return await query.ToListAsync();
        //}

        ////Expense claims 
        //public async Task<ExpenseClaim?> GetByIdWithEmployeeAsync(int id)
        //{
        //    return await _context.Set<ExpenseClaim>()
        //        .Include(e => e.Employee)
        //        .FirstOrDefaultAsync(e => e.Id == id);
        //}

        public async Task<bool> ExistsAsync(int id)
        {
            var entity = await _table.FindAsync(id);
            return entity != null;
        }



        //// This can also be changed in to the EmployeeRepository
        public bool Any(Expression<Func<T, bool>> predicate)
        {
            return _context.Set<T>().Any(predicate);
        }

        //// for project in timeentry
        //public async Task<TimeEntry> GetWithProjectAsync(int id)
        //{
        //    return await _context.Set<TimeEntry>()
        //        .Include(te => te.Project)
        //        .Include(te => te.Employee)
        //        .FirstOrDefaultAsync(te => te.TimeEntryId == id);
        //}



    }
}
