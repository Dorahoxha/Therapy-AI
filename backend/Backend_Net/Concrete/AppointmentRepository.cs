using Backend_Net.Abstract;
using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using System;
using Backend_Net.Context;
using Backend_Net.Concrete;
using Backend_Net.Enums;

namespace Backend_Net.Repositories
{
    public class AppointmentRepository : EntitiesRepository<Appointment>, IAppointmentRepository
    {

        private readonly IApplicationDbContext _context;
        public AppointmentRepository(IApplicationDbContext context) : base(context) { _context = context; }
       

        public async Task<List<Appointment>> GetByPsychologistIdAsync(int psychologistId)
        {
            return await _context.Set<Appointment>()
                .AsNoTracking()
                 .Include(a => a.Patient)
                    .ThenInclude(p => p.User)
                .Where(a => a.PsychologistId == psychologistId && a.Status != AppointmentStatus.Cancelled)
                .OrderBy(a => a.StartTime)
                .ToListAsync();
        }

        public async Task<List<Appointment>> GetByPatientAsync(int patientId)
        {
            return await _context.Set<Appointment>()
                .AsNoTracking()
                .Include(a => a.Patient)
                .Include(a => a.Psychologist)
                    .ThenInclude(p => p!.User)
                .Where(a => a.Patient.Id == patientId)
                .OrderBy(a => a.StartTime)
                .ToListAsync();
        }




        // see if appointments overlap
        public async Task<bool> HasOverlappingAppointmentAsync(
        int psychologistId,
        DateTime startTime,
        DateTime endTime)
            {
                return await _context.Set<Appointment>().AnyAsync(a =>
                    a.PsychologistId == psychologistId &&
                    a.Status != AppointmentStatus.Cancelled &&
                    startTime < a.EndTime &&
                    endTime > a.StartTime
                );
            }

    }
}
