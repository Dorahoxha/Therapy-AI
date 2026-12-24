using Backend_Net.Context;
using Backend_Net.Entities;
using Backend_Net.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Backend_Net.Seed
{
    /// <summary>
    /// Demo accounts so someone trying the app (e.g. with Docker) can sign in as each role.
    /// Runs only when Seed:DemoData is true AND the database has no users yet. Never enable this in production.
    /// </summary>
    public static class DemoDataSeeder
    {
        public static async Task SeedAsync(IServiceProvider services, IConfiguration config)
        {
            if (!config.GetValue<bool>("Seed:DemoData")) return;

            using var scope = services.CreateScope();
            var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            if (await users.Users.AnyAsync()) return;

            var password = config["Seed:DemoPassword"];
            if (string.IsNullOrWhiteSpace(password)) password = "Demo-Pass-2026!";

            async Task<ApplicationUser> Create(string email, string first, string last, UserType type)
            {
                var user = new ApplicationUser { UserName = email, Email = email, FirstName = first, LastName = last, UserType = type, EmailConfirmed = true };
                var result = await users.CreateAsync(user, password);
                if (!result.Succeeded) throw new InvalidOperationException("Demo seed failed: " + string.Join(" ", result.Errors.Select(e => e.Description)));
                return user;
            }

            await Create("admin@demo.local", "Demo", "Admin", UserType.Admin);

            var psyUser = await Create("psychologist@demo.local", "Dina", "Demo", UserType.Psychologist);
            var psychologist = new Psychologist { UserId = psyUser.Id, YearsOfExperience = 6, Bio = "Demo psychologist. Works with stress, anxiety and sleep.", IsAvailable = true };
            db.Set<Psychologist>().Add(psychologist);
            await db.SaveChangesAsync();

            var patUser = await Create("patient@demo.local", "Pat", "Demo", UserType.Patient);
            var patient = new Patient { UserId = patUser.Id, EmergencyContactName = "", IsActive = true, AssignedPsychologistId = psychologist.PsychologistId };
            db.Set<Patient>().Add(patient);
            await db.SaveChangesAsync();

            // so the two can chat straight away
            db.Set<ChatSession>().Add(new ChatSession
            {
                PatientId = patient.Id,
                PsychologistId = psychologist.PsychologistId,
                SessionType = SessionType.Psychologist,
                Status = ChatStatus.Active,
                CreatedAt = DateTime.UtcNow
            });
            await db.SaveChangesAsync();

            Console.WriteLine("Demo accounts created: admin@demo.local, psychologist@demo.local, patient@demo.local");
        }
    }
}
