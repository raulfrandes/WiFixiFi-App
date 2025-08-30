using System.Text.Json.Serialization;

namespace WiFixiFi.API.Models;

public class KpiRecord
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }

    public int? DiagnosisResultId { get; set; }
    public DiagnosisResult? DiagnosisResult { get; set; }

    public int SignalStrengthDbm { get; set; }
    public double SnrDb { get; set; }
    public double ChannelDensityPercent { get; set; }
    public string Band { get; set; } = string.Empty;
    public double ThroughputMbps { get; set; }
    public double JitterMs { get; set; }
    public double PacketLossPercent { get; set; }
    public double BandwidthUtilizationPercent { get; set; }
    public double RetransmissionRatePercent { get; set; }
    public double LatencyMs { get; set; }
    public double InterPacketArrivalMs { get; set; }
}