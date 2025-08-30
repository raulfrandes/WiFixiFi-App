using System.Text.Json.Serialization;

namespace WiFixiFi.API.Dtos;

public class HealingRequestDto
{
    [JsonPropertyName("actionToExecute")]
    public string ActionToExecute { get; set; } = string.Empty;

    [JsonPropertyName("diagnosisId")]
    public int DiagnosisId { get; set; }
}