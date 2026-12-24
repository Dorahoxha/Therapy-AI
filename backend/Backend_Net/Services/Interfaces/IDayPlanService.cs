using Backend_Net.DTO;

namespace Backend_Net.Services.Interfaces
{
    public interface IDayPlanService
    {
        Task<DayPlanDto> GetMineAsync(int userId, DateOnly date);
        Task<DayPlanDto> SaveMineAsync(int userId, DateOnly date, SaveDayPlanRequest request);
        Task<DayPlanSummaryDto> GetMySummaryAsync(int userId, int days);
        Task<DayPlanSummaryDto> GetPatientSummaryAsync(int patientId, int userId, string role, int days);
    }

    public class DayPlanException : Exception
    {
        public int StatusCode { get; }
        public DayPlanException(int statusCode, string message) : base(message) => StatusCode = statusCode;
    }
}
