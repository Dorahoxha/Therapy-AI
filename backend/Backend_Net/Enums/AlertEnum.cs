namespace Backend_Net.Enums
{
    public enum TriggeredType
    {
        HeartRate,
        MoodTest,
        JournalEntry,
        Other
    }

    public enum SeverityType
    {
        Low,
        Medium,
        High,
        Critical
    }

    public enum AlertStatus
    {
        Active,
        Resolved,
        Cancelled
    }
}
