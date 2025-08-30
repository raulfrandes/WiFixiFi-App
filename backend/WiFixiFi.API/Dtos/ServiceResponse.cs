namespace WiFixiFi.API.Dtos;

public class ServiceResponse<T>
{
    public T? Data { get; set; }
    public bool IsSuccess { get; set; } = true;
    public string Message { get; set; } = string.Empty;
    public string Status { get; set; } = "Success"; // Can be "Success", "Collecting", "Error"
}