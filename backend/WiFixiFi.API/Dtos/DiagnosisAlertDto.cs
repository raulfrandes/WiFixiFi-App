using System.Text.Json;

namespace WiFixiFi.API.Dtos;

public class DiagnosisAlertDto
{
    public int DiagnosisId { get; set; }
    public DateTime Timestamp { get; set; }
    public string UserId { get; set; } = string.Empty;
    public string PredictedFault { get; set; } = string.Empty;
    public double Confidence { get; set; }
    public string? RootCause { get; set; }
    public string? RecommendedAction { get; set; }

    public JsonElement? FaultExplanation { get; set; }
    public JsonElement? RcaExplanation { get; set; }
    public JsonElement? ActionParameters { get; set; }

    public List<KpiRecordDto> KpiRecords { get; set; } = new();
}