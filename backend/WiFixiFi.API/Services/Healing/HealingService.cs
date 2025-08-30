using WiFixiFi.API.Models;

namespace WiFixiFi.API.Services.Healing;

public class HealingService
{
    private readonly IEnumerable<IHealingAction> _actions;
    private readonly ILogger<HealingService> _logger;

    public HealingService(IEnumerable<IHealingAction> actions, ILogger<HealingService> logger)
    {
        _actions = actions;
        _logger = logger;
    }

    public async Task<bool> ExecuteActionAsync(string actionName, DiagnosisResult diagnosis)
    {
        var actionToExecute = _actions.FirstOrDefault(a => a.ActionName.Equals(actionName, StringComparison.OrdinalIgnoreCase));

        if (actionToExecute == null)
        {
            _logger.LogWarning("No healing action found for '{ActionName}'", actionName);
            return false;
        }

        _logger.LogInformation("Executing healing action: '{ActionName}'", actionName);
        return await actionToExecute.ExecuteAsync(diagnosis);
    }
}