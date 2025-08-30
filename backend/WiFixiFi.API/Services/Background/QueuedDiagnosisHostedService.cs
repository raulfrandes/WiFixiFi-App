namespace WiFixiFi.API.Services.Background;

public class QueuedDiagnosisHostedService : BackgroundService
{
    private readonly ILogger<QueuedDiagnosisHostedService> _logger;
    private readonly DiagnosisTaskQueue _taskQueue;
    private readonly IServiceProvider _serviceProvider;

    public QueuedDiagnosisHostedService(
        ILogger<QueuedDiagnosisHostedService> logger,
        DiagnosisTaskQueue taskQueue,
        IServiceProvider serviceProvider)
    {
        _logger = logger;
        _taskQueue = taskQueue;
        _serviceProvider = serviceProvider;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Queued Diagnosis Hosted Service is running.");

        while (!stoppingToken.IsCancellationRequested)
        {
            var workItem = await _taskQueue.DequeueAsync(stoppingToken);

            try
            {
                
                await using var scope = _serviceProvider.CreateAsyncScope();
                var diagnosticsService = scope.ServiceProvider.GetRequiredService<DiagnosticsService>();

                _logger.LogInformation("New item dequeued. Processing...");
                await diagnosticsService.ProcessAndDiagnoseData(workItem);
                _logger.LogInformation("Background processing of item complete.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error occurred executing work item.");
            }
        }
    }
}