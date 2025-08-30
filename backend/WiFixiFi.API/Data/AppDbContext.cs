using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using WiFixiFi.API.Models;

namespace WiFixiFi.API.Data;

public class AppDbContext : IdentityDbContext<ApplicationUser>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<DiagnosisResult> DiagnosisResults { get; set; }
    public DbSet<KpiRecord> KpiRecords { get; set; }
}