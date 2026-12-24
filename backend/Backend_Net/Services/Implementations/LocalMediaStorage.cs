using Backend_Net.Services.Interfaces;

namespace Backend_Net.Services.Implementations
{
    /// <summary>Stores uploads under wwwroot/uploads/mindfulness, served by UseStaticFiles.</summary>
    public class LocalMediaStorage : IMediaStorage
    {
        private const string Folder = "uploads/mindfulness";
        private readonly string _root;

        public LocalMediaStorage(IWebHostEnvironment env)
        {
            var webRoot = env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");
            _root = Path.Combine(webRoot, "uploads", "mindfulness");
        }

        public async Task<string> SaveAsync(IFormFile file, string extension)
        {
            Directory.CreateDirectory(_root);

            var name = $"{Guid.NewGuid():N}{extension}";
            await using var stream = File.Create(Path.Combine(_root, name));
            await file.CopyToAsync(stream);

            return $"/{Folder}/{name}";
        }

        public void Delete(string relativePath)
        {
            if (string.IsNullOrWhiteSpace(relativePath) || !relativePath.StartsWith($"/{Folder}/"))
                return;

            // Only the file name is used, so a stored path can never point outside the uploads folder.
            var path = Path.Combine(_root, Path.GetFileName(relativePath));
            if (File.Exists(path))
                File.Delete(path);
        }
    }
}
