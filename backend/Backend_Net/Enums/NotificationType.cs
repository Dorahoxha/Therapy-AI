namespace Backend_Net.Enums
{
    public enum NotificationType
    {
        General = 0,
        ChatMessage = 1,
        AppointmentCreated = 2,
        AppointmentUpdated = 3,
        AppointmentCancelled = 4,
        CriticalMentalHealth = 5,
        AdminAnnouncement = 6
    }

    public enum NotificationSeverity
    {
        Normal ,
        Important,
        Critical 
    }


}
