namespace Backend_Net.DTO
{
    public class DayPlanTaskDto
    {
        public string Id { get; set; } = "";
        public string Text { get; set; } = "";
        public bool Done { get; set; }
    }

    public class DayPlanDto
    {
        public string Date { get; set; } = "";          // yyyy-MM-dd
        public string? Intention { get; set; }
        public List<DayPlanTaskDto> Tasks { get; set; } = new();
        public int? EveningRating { get; set; }
        public string? EveningNote { get; set; }
        public int? MoodScore { get; set; }              // that day's check-in score, if any
    }

    public class SaveDayPlanRequest
    {
        public string? Intention { get; set; }
        public List<DayPlanTaskDto> Tasks { get; set; } = new();
        public int? EveningRating { get; set; }
        public string? EveningNote { get; set; }
    }

    /// <summary>Plans over a period, with how check-in scores compare on planned and unplanned days.</summary>
    public class DayPlanSummaryDto
    {
        public int Days { get; set; }
        public int PlannedDays { get; set; }
        public int? AverageCompletionPercent { get; set; }
        public double? AverageEveningRating { get; set; }

        public double? AverageMoodOnPlannedDays { get; set; }
        public double? AverageMoodOnOtherDays { get; set; }
        public int MoodDaysPlanned { get; set; }
        public int MoodDaysOther { get; set; }

        public List<DayPlanDto> Recent { get; set; } = new();   // newest first
    }
}
