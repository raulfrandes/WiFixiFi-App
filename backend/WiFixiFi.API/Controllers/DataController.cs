using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using System.Security.Claims;
using System.Text.Json;
using WiFixiFi.API.Dtos;
using WiFixiFi.API.Hubs;
using WiFixiFi.API.Services.Background;

namespace WiFixiFi.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DataController : ControllerBase
{
    private readonly DiagnosisTaskQueue _taskQueue;
    private readonly ILogger<DataController> _logger;
    private readonly IHubContext<DiagnosticsHub> _hubContext;

    public DataController(DiagnosisTaskQueue taskQueue, ILogger<DataController> logger, IHubContext<DiagnosticsHub> hubContext)
    {
        _taskQueue = taskQueue;
        _logger = logger;
        _hubContext = hubContext;
    }

    [HttpPost("ingest")]
    [Authorize]
    public async Task<IActionResult> IngestData([FromBody] KpiDataDto data)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
        {
            return Unauthorized("User ID not found in token.");
        }

        data.UserId = userId;

        _logger.LogInformation("Request received from UserId: {UserId}. Enqueuing for background processing...", userId);

        var jsonString = JsonSerializer.Serialize(data);
        var jsonElement = JsonSerializer.Deserialize<JsonElement>(jsonString);

        _taskQueue.EnqueueAsync(jsonElement);

        await _hubContext.Clients.User(userId).SendAsync("ReceiveKpiUpdate", data);

        return Accepted(new { message = "Data accepted for background processing and sent to client." });
    }
}