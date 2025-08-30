using System.Text.Json.Serialization;

namespace WiFixiFi.API.Dtos;

public class KpiDataDto
{
    [JsonPropertyName("userId")]
    public string UserId { get; set; } = string.Empty;

    [JsonPropertyName("timestamp")]
    public double Timestamp { get; set; }

    [JsonPropertyName("signal_strength_dbm")]
    public int SignalStrengthDbm { get; set; }

    [JsonPropertyName("snr_db")]
    public double SnrDb { get; set; }

    [JsonPropertyName("channel_density_percent")]
    public double ChannelDensityPercent { get; set; }

    [JsonPropertyName("throughput_mbps")]
    public double ThroughputMbps { get; set; }

    [JsonPropertyName("jitter_ms")]
    public double JitterMs { get; set; }

    [JsonPropertyName("packet_loss_percent")]
    public double PacketLossPercent { get; set; }

    [JsonPropertyName("requested_bandwidth_mbps")]
    public double RequestedBandwidthMbps { get; set; }

    [JsonPropertyName("bandwidth_utilization_percent")]
    public double BandwidthUtilizationPercent { get; set; }

    [JsonPropertyName("retransmission_rate_percent")]
    public double RetransmissionRatePercent { get; set; }

    [JsonPropertyName("latency_ms")]
    public double LatencyMs { get; set; }

    [JsonPropertyName("inter_packet_arrival_ms")]
    public double InterPacketArrivalMs { get; set; }

    [JsonPropertyName("band")]
    public string Band { get; set; } = string.Empty;
}