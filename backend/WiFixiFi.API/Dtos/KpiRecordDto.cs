namespace WiFixiFi.API.Dtos;

public class KpiRecordDto
{
    public string UserId { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
    public string Band { get; set; } = string.Empty;

    public int SignalStrengthDbm { get; set; }
    public double SnrDb { get; set; }
    public double ChannelDensityPercent { get; set; }
    public double ThroughputMbps { get; set; }
    public double JitterMs { get; set; }
    public double PacketLossPercent { get; set; }
    public double BandwidthUtilizationPercent { get; set; }
    public double RetransmissionRatePercent { get; set; }
    public double LatencyMs { get; set; }
    public double InterPacketArrivalMs { get; set; }
}