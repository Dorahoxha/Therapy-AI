using Backend_Net.Abstract;
using Backend_Net.DTO;
using Backend_Net.Services.Interfaces;

namespace Backend_Net.Seed
{
    /// <summary>
    /// Creates a default daily check-in template when none exists yet,
    /// so the patient's Mood screen works before a psychologist builds their own.
    /// </summary>
    public static class MoodTestSeeder
    {
        public static async Task SeedAsync(IServiceProvider services)
        {
            using var scope = services.CreateScope();
            var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("MoodTestSeeder");

            try
            {
                var repo = scope.ServiceProvider.GetRequiredService<IMoodTestRepository>();
                if (await repo.AnyTemplateAsync())
                    return;

                var service = scope.ServiceProvider.GetRequiredService<IMoodTestService>();
                var id = await service.CreateTemplateAsync(BuildDefault());
                logger.LogInformation("Seeded default mood test template (id {Id}).", id);
            }
            catch (Exception ex)
            {
                // Never block startup (e.g. database not migrated yet).
                logger.LogWarning(ex, "Could not seed the default mood test template.");
            }
        }

        private static List<MoodOptionUpsertDto> Options(params string[] texts) =>
            texts.Select((t, i) => new MoodOptionUpsertDto { Text = t, Value = i + 1, Order = i + 1 }).ToList();

        private static MoodTemplateUpsertDto BuildDefault() => new()
        {
            Title = "Daily Check-In",
            Description = "A quick look at how you are doing today.",
            SetActive = true,
            Questions = new List<MoodQuestionUpsertDto>
            {
                // The first non-text question is shown by the app as the emoji row.
                new() { Order = 1, Text = "How are you feeling today?", QuestionType = "Scale",
                        Options = Options("😞", "😕", "😐", "🙂", "😀") },

                new() { Order = 2, Text = "How well did you sleep last night?", QuestionType = "SingleChoice",
                        Options = Options("Very poorly", "Poorly", "Okay", "Well", "Very well") },

                new() { Order = 3, Text = "How is your energy level?", QuestionType = "SingleChoice",
                        Options = Options("Very low", "Low", "Medium", "High", "Very high") },

                // Inverted: a higher answer means a worse mood, so it lowers the score.
                new() { Order = 4, Text = "How stressed do you feel?", QuestionType = "SingleChoice", IsInverted = true,
                        Options = Options("Not at all", "A little", "Somewhat", "Quite a bit", "Extremely") },

                new() { Order = 5, Text = "How anxious do you feel?", QuestionType = "SingleChoice", IsInverted = true,
                        Options = Options("Not at all", "A little", "Somewhat", "Quite a bit", "Extremely") },

                // Last question being text makes it optional in the app.
                new() { Order = 6, Text = "Is there anything you would like to share?", QuestionType = "Text" }
            }
        };
    }
}
