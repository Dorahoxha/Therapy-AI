using System.Net.Http.Headers;
using System.Text.Json;

namespace Backend_Net.Services.OpenAI
{
    public class OpenAIChatService : IOpenAIChatService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _config;

        private const string Endpoint =
            "https://api.openai.com/v1/chat/completions";

        public OpenAIChatService(
            HttpClient httpClient,
            IConfiguration config)
        {
            _httpClient = httpClient;
            _config = config;

            _httpClient.DefaultRequestHeaders.Authorization =
                new AuthenticationHeaderValue(
                    "Bearer",
                    _config["OpenAI:ApiKey"]);
        }

        //public async Task<string> GenerateReplyAsync(
        //    string userMessage,
        //    CancellationToken cancellationToken)
        public async Task<string> GenerateReplyAsync(
        IEnumerable<(string Role, string Content)> messages,
        CancellationToken cancellationToken)
        {
            var payload = new
            {
                model = "gpt-4.1-mini",
                temperature = 0.4,
                messages = messages.Select(m => new
                {
                    role = m.Role,
                    content = m.Content
                })
            };

            using var response = await _httpClient.PostAsJsonAsync(
                Endpoint,
                payload,
                cancellationToken);

            response.EnsureSuccessStatusCode();

            using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var json = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);

            return json
                .RootElement
                .GetProperty("choices")[0]
                .GetProperty("message")
                .GetProperty("content")
                .GetString()
                ?? "I'm here with you.";
        }
    }
}
