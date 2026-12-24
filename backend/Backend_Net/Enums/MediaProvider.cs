namespace Backend_Net.Enums
{
    public enum MediaProvider
    {
        None = 0,        // no media attached yet
        DirectFile = 1,  // uploaded file served by this API
        YouTube = 2      // external YouTube link
    }
}
