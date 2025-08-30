using Microsoft.Playwright;
using System.Text.Json;

namespace WiFixiFi.API.Services.Healing;

public class ChangeWifiChannelAction : IHealingAction
{
    public string ActionName => "Change_WiFi_Channel";
    private readonly ILogger<ChangeWifiChannelAction> _logger;

    public ChangeWifiChannelAction(ILogger<ChangeWifiChannelAction> logger)
    {
        _logger = logger;
    }

    public async Task<bool> ExecuteAsync(Models.DiagnosisResult diagnosis)
    {
        if (string.IsNullOrEmpty(diagnosis.ActionParameters))
        {
            _logger.LogWarning("Change_WiFi_Channel action called, but no ActionParameters were provided.");
            return false;
        }

        var parameters = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(diagnosis.ActionParameters);
        if (parameters == null || !parameters.ContainsKey("band") || !parameters.ContainsKey("channel"))
        {
            _logger.LogWarning("ActionParameters for Change_WiFi_Channel are invalid.");
            return false;
        }

        string band = parameters["band"].GetString() ?? "";
        string targetChannel = parameters["channel"].ToString();

        try
        {
            using var playwright = await Playwright.CreateAsync();
            await using var browser = await playwright.Chromium.LaunchAsync(new() { Headless = false });
            var page = await browser.NewPageAsync();
            _logger.LogInformation("Executing Change_WiFi_Channel to band {Band} and channel {Channel}", band, targetChannel);

            await page.GotoAsync("http://192.168.1.1");
            await page.FillAsync("#login_username", "admin");
            await page.FillAsync("#login_password", "digi");
            await page.ClickAsync("#login_singIn");
            await page.Locator("#header_userinfo_logout").WaitForAsync();
            _logger.LogInformation("Login successful.");

            await page.ClickAsync("#m_twoMenu_basicSetup");
            await page.ClickAsync("#m_secthrMenu_wlan");

            if (band == "2.4GHz")
            {
                await page.ClickAsync("#m_thrMenu_advancedConf24g");
                await page.Locator("h4:has-text('WIFI Advanced Settings 2.4GHz')").WaitForAsync();

                _logger.LogInformation("Navigated to {Band} settings page.", band);

                _logger.LogInformation("Clicking the channel input field to reveal options...");
                await page.ClickAsync("#wlMapadvanced2_channel");

                _logger.LogInformation("Selecting channel {Channel} from the list...", targetChannel);
                await page.GetByText(targetChannel, new() { Exact = true }).ClickAsync();

                _logger.LogInformation("Clicking 'Apply' button...");
                await page.ClickAsync("#wlMapadvanced2_apply");
            }
            else if (band == "5GHz")
            {
                await page.ClickAsync("#m_thrMenu_advancedConf5g");
                await page.Locator("h4:has-text('WIFI Advanced Settings 5GHz')").WaitForAsync();

                _logger.LogInformation("Navigated to {Band} settings page.", band);

                _logger.LogInformation("Clicking the channel input field to reveal options...");
                await page.ClickAsync("#wlMapadvanced5_channel");

                _logger.LogInformation("Selecting channel {Channel} from the list...", targetChannel);
                await page.GetByText(targetChannel, new() { Exact = true }).ClickAsync();

                _logger.LogInformation("Clicking 'Apply' button...");
                await page.ClickAsync("#wlMapadvanced5_apply");
            }
            else
            {
                _logger.LogError("Invalid band specified: {Band}", band);
                return false;
            }

            _logger.LogInformation("Successfully applied new WiFi channel settings for {Band}.", band);
            await Task.Delay(3000);
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to execute Change_WiFi_Channel action.");
            return false;
        }
    }
}