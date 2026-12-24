namespace Backend_Net.Services.OpenAI
{
    public interface IOpenAIChatService
    {
       // Task<string> GenerateReplyAsync(
       //string userMessage,
       //CancellationToken cancellationToken);


        // context 

        Task<string> GenerateReplyAsync(
        IEnumerable<(string Role, string Content)> messages,
        CancellationToken cancellationToken);
    }
}
