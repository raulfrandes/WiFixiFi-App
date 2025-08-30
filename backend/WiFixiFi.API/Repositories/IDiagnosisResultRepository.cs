using WiFixiFi.API.Models;

namespace WiFixiFi.API.Repositories;

public interface IDiagnosisResultRepository
{
    Task AddAsync(DiagnosisResult diagnosisResult);
    Task<DiagnosisResult?> GetLatestByUserIdAsync(string userId);
    Task<IEnumerable<DiagnosisResult>> GetHistoryByUserIdAsync(string userId);
    Task<IEnumerable<KpiRecord>> GetKpiRecordsForDiagnosisAsync(int diagnosisId);
    Task<DiagnosisResult?> GetByIdAsync(int id);
}