namespace Backend_Net.Services.Interfaces
{
    /// <summary>Where uploaded exercise media lives. Swap the implementation for cloud storage later.</summary>
    public interface IMediaStorage
    {
        /// <summary>Saves the file and returns the relative public path (e.g. "/uploads/mindfulness/abc.mp4").</summary>
        Task<string> SaveAsync(IFormFile file, string extension);

        /// <summary>Deletes a file previously returned by SaveAsync. Missing files are ignored.</summary>
        void Delete(string relativePath);
    }
}
