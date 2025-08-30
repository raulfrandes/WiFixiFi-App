using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WiFixiFi.API.Services;

namespace WiFixiFi.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DiagnosticsController : ControllerBase
{
    private readonly DiagnosticsService _service;

    public DiagnosticsController(DiagnosticsService service)
    {
        _service = service;
    }

    [HttpGet("latest/{userId}")]
    [Authorize]
    public async Task<IActionResult> GetLatest(string userId)
    {
        var result = await _service.GetLatestDiagnosis(userId);
        if (result == null)
        {
            return NotFound();
        }
        return Ok(result);
    }

    [HttpGet("history/{userId}")]
    [Authorize]
    public async Task<IActionResult> GetHistory(string userId)
    {
        var results = await _service.GetHistory(userId);
        return Ok(results);
    }

    [HttpGet("{id}/kpidata")]
    [Authorize]
    public async Task<IActionResult> GetKpiDataForDiagnosis(int id)
    {
        var kpiData = await _service.GetKpiHistoryForDiagnosis(id);
        if (!kpiData.Any())
        {
            return NotFound($"No KPI data found for diagnosis ID {id}.");
        }
        return Ok(kpiData);
    }
}