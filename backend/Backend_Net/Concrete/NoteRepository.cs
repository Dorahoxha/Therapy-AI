using Backend_Net.Abstract;
using Backend_Net.Context;
using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using System;
using Backend_Net.Context;
using Backend_Net.DTO;

namespace Backend_Net.Concrete
{
    public class NoteRepository : EntitiesRepository<Note> , INoteRepository
    {
        //private readonly IEntitiesRepository;

        public NoteRepository(IApplicationDbContext context) : base(context)
        {
        }

        public async Task AddAsync(Note note)
        {
            await _context.Set<Note>().AddAsync(note);
            await _context.SaveChangesAsync();
        }

        public async Task<Note?> GetByIdAsync(int id)
        {
            return await _context.Set<Note>()
                .Include(n => n.Psychologist)
                .Include(n => n.Patient)
                .FirstOrDefaultAsync(n => n.Id == id);
        }

        public async Task<IEnumerable<Note>> GetByPatientIdAsync(int patientId)
        {
            return await _context.Set<Note>()
                .Where(n => n.PatientId == patientId)
                .OrderByDescending(n => n.CreatedAt)
                .ToListAsync();
        }


        // For PatientList , here probably we can add also sessions that can be chats . So notes can created by appointments or chat sessions .
        public async Task<IEnumerable<PsychologistPatientDto>> GetMyPatientsAsync(int psychologistId)
        {
            return await _context.Set<Note>()
                .AsNoTracking()
                .Where(n => n.PsychologistId == psychologistId && n.PatientId != null)
                .GroupBy(n => n.PatientId!.Value)
                .Select(g => new PsychologistPatientDto
                {
                    PatientId = g.Key,
                    PatientName = g
                        .Select(x => x.Patient!.User!.FirstName + " " + x.Patient!.User!.LastName)
                        .First(),
                    LastNoteAt = g.Max(x => x.CreatedAt)
                })
                .OrderByDescending(x => x.LastNoteAt)
                .ToListAsync();
        }

        // Function like the  above , need to get the notes specifically from a appointment , because the patient can have many appointments .

        public async Task<IEnumerable<Note>> GetByAppointmentIdAsync(int appointmentId)
        {
            return await _context.Set<Note>()
              .Where(n => n.AppointmentId == appointmentId)
              .OrderByDescending(n => n.CreatedAt)
              .ToListAsync();
        }


        public async Task UpdateAsync(Note note)
        {
            _context.Set<Note>().Update(note);
            await _context.SaveChangesAsync();
        }

        public async Task DeleteAsync(Note note)
        {
            _context.Set<Note>().Remove(note);
            await _context.SaveChangesAsync();
        }

    }
}