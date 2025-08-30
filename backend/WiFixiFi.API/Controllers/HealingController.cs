using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WiFixiFi.API.Dtos;
using WiFixiFi.API.Repositories;
using WiFixiFi.API.Services.Healing;

namespace WiFixiFi.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class HealingController : ControllerBase
{
    private readonly HealingService _healingService;
    private readonly IDiagnosisResultRepository _diagnosisRepository;

    public HealingController(HealingService healingService, IDiagnosisResultRepository diagnosisRepository)
    {
        _healingService = healingService;
        _diagnosisRepository = diagnosisRepository;
    }

    [HttpPost("execute")]
    public async Task<IActionResult> ExecuteHealingAction([FromBody] HealingRequestDto request)
    {
        if (request.DiagnosisId == 0)
        {
            return BadRequest("DiagnosisId is required.");
        }

        var diagnosis = await _diagnosisRepository.GetByIdAsync(request.DiagnosisId);
        if (diagnosis == null)
        {
            return NotFound("Diagnosis not found.");
        }

        var success = await _healingService.ExecuteActionAsync(request.ActionToExecute, diagnosis);

        if (success)
        {
            return Ok(new { message = $"Successfully executed action: {request.ActionToExecute}" });
        }

        return BadRequest(new { message = $"Failed to execute action: {request.ActionToExecute}" });
    }
}