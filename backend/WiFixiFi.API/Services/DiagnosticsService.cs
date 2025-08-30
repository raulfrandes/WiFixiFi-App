using Microsoft.AspNetCore.SignalR;
using System.Text;
using System.Text.Json;
using WiFixiFi.API.Dtos;
using WiFixiFi.API.Hubs;
using WiFixiFi.API.Models;
using WiFixiFi.API.Repositories;

namespace WiFixiFi.API.Services;

public class DiagnosticsService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IDiagnosisResultRepository _repository;
    private readonly ILogger<DiagnosticsService> _logger;
    private readonly IHubContext<DiagnosticsHub> _hubContext;

    public DiagnosticsService(
        IHttpClientFactory httpClientFactory,
        IDiagnosisResultRepository repository,
        ILogger<DiagnosticsService> logger,
        IHubContext<DiagnosticsHub> hubContext)
    {
        _httpClientFactory = httpClientFactory;
        _repository = repository;
        _logger = logger;
        _hubContext = hubContext;
    }

    public async Task<ServiceResponse<DiagnosisResult>> ProcessAndDiagnoseData(JsonElement data)
    {
        _logger.LogInformation("Forwarding data to AI Engine...");
        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            var content = new StringContent(data.ToString(), Encoding.UTF8, "application/json");
            var response = await httpClient.PostAsync("http://localhost:5001/diagnose", content);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("AI Engine returned an error: {StatusCode}", response.StatusCode);
                return new ServiceResponse<DiagnosisResult> { IsSuccess = false, Status = "Error", Message = "AI Engine call failed." };
            }

            var responseBody = await response.Content.ReadAsStringAsync();
            using var jsonDoc = JsonDocument.Parse(responseBody);
            var root = jsonDoc.RootElement;

            if (root.TryGetProperty("status", out var statusElement))
            {
                string status = statusElement.GetString() ?? "";

                if (status == "collecting")
                {
                    var message = root.TryGetProperty("message", out var msg) ? msg.GetString() : "Collecting data...";
                    _logger.LogInformation("AI Engine Status: {StatusMessage}", message);
                    return new ServiceResponse<DiagnosisResult> { IsSuccess = true, Status = "Collecting", Message = message };
                }

                if (status == "diagnosis_complete")
                {
                    _logger.LogInformation("AI Engine returned a complete diagnosis. Manually constructing result object.");

                    var newDiagnosis = new DiagnosisResult
                    {
                        Timestamp = DateTime.UtcNow,
                        PredictedFault = root.GetProperty("predicted_fault").GetString() ?? "Unknown",
                        Confidence = root.GetProperty("confidence").GetDouble(),
                        RootCause = root.TryGetProperty("root_cause", out var rc) ? rc.GetString() : null,
                        RecommendedAction = root.TryGetProperty("recommended_action", out var ra) ? ra.GetString() : null,
                        FaultExplanation = root.TryGetProperty("fault_explanation", out var fe) ? fe.GetRawText() : null,
                        RcaExplanation = root.TryGetProperty("rca_explanation", out var re) ? re.GetRawText() : null,
                        ActionParameters = root.TryGetProperty("action_parameters", out var ap) ? ap.GetRawText() : null,
                    };

                    var kpiDto = JsonSerializer.Deserialize<KpiDataDto>(data.GetRawText(), new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                    if (kpiDto != null)
                    {
                        newDiagnosis.UserId = kpiDto.UserId;
                        var kpiRecord = new KpiRecord
                        {
                            UserId = kpiDto.UserId,
                            Timestamp = DateTime.UtcNow,
                            SignalStrengthDbm = kpiDto.SignalStrengthDbm,
                            SnrDb = kpiDto.SnrDb,
                            ChannelDensityPercent = kpiDto.ChannelDensityPercent,
                            Band = kpiDto.Band,
                            ThroughputMbps = kpiDto.ThroughputMbps,
                            JitterMs = kpiDto.JitterMs,
                            PacketLossPercent = kpiDto.PacketLossPercent,
                            BandwidthUtilizationPercent = kpiDto.BandwidthUtilizationPercent,
                            RetransmissionRatePercent = kpiDto.RetransmissionRatePercent,
                            LatencyMs = kpiDto.LatencyMs,
                            InterPacketArrivalMs = kpiDto.InterPacketArrivalMs,
                        };
                        newDiagnosis.KpiRecords.Add(kpiRecord);
                    }

                    await _repository.AddAsync(newDiagnosis);
                    _logger.LogInformation("Successfully saved new diagnosis with ID {Id} to database.", newDiagnosis.Id);

                    var diagnosisAlertDto = new DiagnosisAlertDto
                    {
                        DiagnosisId = newDiagnosis.Id,
                        Timestamp = newDiagnosis.Timestamp,
                        UserId = newDiagnosis.UserId,
                        PredictedFault = newDiagnosis.PredictedFault,
                        Confidence = newDiagnosis.Confidence,
                        RootCause = newDiagnosis.RootCause,
                        RecommendedAction = newDiagnosis.RecommendedAction,
                        FaultExplanation = newDiagnosis.FaultExplanation == null ? null : JsonSerializer.Deserialize<JsonElement>(newDiagnosis.FaultExplanation),
                        RcaExplanation = newDiagnosis.RcaExplanation == null ? null : JsonSerializer.Deserialize<JsonElement>(newDiagnosis.RcaExplanation),
                        ActionParameters = newDiagnosis.ActionParameters == null ? null : JsonSerializer.Deserialize<JsonElement>(newDiagnosis.ActionParameters),
                        KpiRecords = newDiagnosis.KpiRecords.Select(kpi => new KpiRecordDto
                        {
                            UserId = kpi.UserId,
                            Timestamp = kpi.Timestamp,
                            Band = kpi.Band,
                            SignalStrengthDbm = kpi.SignalStrengthDbm,
                            SnrDb = kpi.SnrDb,
                            ChannelDensityPercent = kpi.ChannelDensityPercent,
                            ThroughputMbps = kpi.ThroughputMbps,
                            JitterMs = kpi.JitterMs,
                            PacketLossPercent = kpi.PacketLossPercent,
                            BandwidthUtilizationPercent = kpi.BandwidthUtilizationPercent,
                            RetransmissionRatePercent = kpi.RetransmissionRatePercent,
                            LatencyMs = kpi.LatencyMs,
                            InterPacketArrivalMs = kpi.InterPacketArrivalMs
                        }).ToList()
                    };

                    await _hubContext.Clients.User(newDiagnosis.UserId).SendAsync("ReceiveDiagnosisAlert", diagnosisAlertDto);

                    return new ServiceResponse<DiagnosisResult> { Data = newDiagnosis, Status = "Success" };
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "An error occurred while processing diagnosis.");
        }

        return new ServiceResponse<DiagnosisResult> { IsSuccess = false, Status = "Error", Message = "An internal backend error occurred." };
    }

    public async Task<DiagnosisResult?> GetLatestDiagnosis(string userId)
    {
        return await _repository.GetLatestByUserIdAsync(userId);
    }

    public async Task<IEnumerable<DiagnosisResult>> GetHistory(string userId)
    {
        return await _repository.GetHistoryByUserIdAsync(userId);
    }

    public async Task<IEnumerable<KpiRecord>> GetKpiHistoryForDiagnosis(int diagnosisId)
    {
        return await _repository.GetKpiRecordsForDiagnosisAsync(diagnosisId);
    }
}