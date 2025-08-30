using System.Text.Json;
using System.Threading.Channels;

namespace WiFixiFi.API.Services.Background;

public class DiagnosisTaskQueue
{
    private readonly Channel<JsonElement> _queue;

    public DiagnosisTaskQueue()
    {
        _queue = Channel.CreateUnbounded<JsonElement>();
    }

    public async ValueTask EnqueueAsync(JsonElement workItem)
    {
        await _queue.Writer.WriteAsync(workItem);
    }

    public async ValueTask<JsonElement> DequeueAsync(CancellationToken cancellationToken)
    {
        return await _queue.Reader.ReadAsync(cancellationToken);
    }
}