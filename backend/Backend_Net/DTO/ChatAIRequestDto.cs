namespace Backend_Net.DTO;

public sealed class ChatAIRequestDto
{
    public int ChatSessionId { get; init; }
    public string Message { get; init; } = string.Empty;
}
