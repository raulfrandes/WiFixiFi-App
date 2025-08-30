using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace WiFixiFi.API.Models;

public class DiagnosisResult
{
    [JsonIgnore]
    public int Id { get; set; }

    public DateTime Timestamp { get; set; }
    public string UserId { get; set; } = string.Empty;

    [JsonPropertyName("predicted_fault")]
    public string PredictedFault { get; set; } = string.Empty;

    [JsonPropertyName("confidence")]
    public double Confidence { get; set; }

    [JsonPropertyName("root_cause")]
    public string? RootCause { get; set; }

    [JsonPropertyName("recommended_action")]
    public string? RecommendedAction { get; set; }

    [Column(TypeName = "jsonb")]
    [JsonPropertyName("fault_explanation")]
    public string? FaultExplanation { get; set; }

    [Column(TypeName = "jsonb")]
    [JsonPropertyName("rca_explanation")]
    public string? RcaExplanation { get; set; }

    [Column(TypeName = "jsonb")]
    [JsonPropertyName("action_parameters")]
    public string? ActionParameters { get; set; }

    public List<KpiRecord> KpiRecords { get; set; } = new();
}