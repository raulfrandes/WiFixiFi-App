using Microsoft.Playwright;

namespace WiFixiFi.API.Services.Healing;

public class RebootRouterAction : IHealingAction
{
    public string ActionName => "Restart_Router";

    private readonly ILogger<RebootRouterAction> _logger;

    public RebootRouterAction(ILogger<RebootRouterAction> logger)
    {
        _logger = logger;
    }

    public async Task<bool> ExecuteAsync(Models.DiagnosisResult diagnosis)
    {
        try
        {
            using var playwright = await Playwright.CreateAsync();

            await using var browser = await playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions
            {
                Headless = false
            });

            var page = await browser.NewPageAsync();
            _logger.LogInformation("Attempting to reboot router for user {UserId}", diagnosis.UserId);

            page.Dialog += (_, dialog) => {
                _logger.LogInformation("Confirmation dialog appeared. Accepting.");
                dialog.AcceptAsync();
            };

            await page.GotoAsync("http://192.168.1.1");
            _logger.LogInformation("Navigated to router admin panel.");

            await page.FillAsync("#login_username", "admin");
            await page.FillAsync("#login_password", "digi");

            await page.ClickAsync("#login_singIn");
            _logger.LogInformation("Login submitted.");

            await page.Locator("#header_userinfo_logout").WaitForAsync();
            _logger.LogInformation("Login successful, main page loaded.");

            var rebootButton = page.Locator("#deviceInfo_reboot");
            await rebootButton.ClickAsync();
            _logger.LogInformation("Reboot button clicked.");

            await Task.Delay(2000);

            _logger.LogInformation("Router reboot command issued successfully.");
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to execute router reboot action for user {UserId}. Exception: {Message}", diagnosis.UserId, ex.Message);
            return false;
        }
    }
}