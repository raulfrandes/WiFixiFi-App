using WiFixiFi.API.Models;

namespace WiFixiFi.API.Services.Healing;

public interface IHealingAction
{
    string ActionName { get; }

    Task<bool> ExecuteAsync(DiagnosisResult diagnosis);
}