using Microsoft.EntityFrameworkCore;
using WiFixiFi.API.Data;
using WiFixiFi.API.Models;

namespace WiFixiFi.API.Repositories;

public class DiagnosisResultRepository : IDiagnosisResultRepository
{
    private readonly AppDbContext _context;

    public DiagnosisResultRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task AddAsync(DiagnosisResult diagnosisResult)
    {
        await _context.DiagnosisResults.AddAsync(diagnosisResult);
        await _context.SaveChangesAsync();
    }

    public async Task<DiagnosisResult?> GetLatestByUserIdAsync(string userId)
    {
        return await _context.DiagnosisResults
            .Where(d => d.UserId == userId)
            .OrderByDescending(d => d.Timestamp)
            .FirstOrDefaultAsync();
    }

    public async Task<IEnumerable<DiagnosisResult>> GetHistoryByUserIdAsync(string userId)
    {
        return await _context.DiagnosisResults
            .Where(d => d.UserId == userId)
            .OrderByDescending(d => d.Timestamp)
            .ToListAsync();
    }

    public async Task<IEnumerable<KpiRecord>> GetKpiRecordsForDiagnosisAsync(int diagnosisId)
    {
        return await _context.KpiRecords
            .Where(k => k.DiagnosisResultId == diagnosisId)
            .OrderBy(k => k.Timestamp)
            .ToListAsync();
    }

    public async Task<DiagnosisResult?> GetByIdAsync(int id)
    {
        return await _context.DiagnosisResults.FindAsync(id);
    }
}