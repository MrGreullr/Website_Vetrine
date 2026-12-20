namespace App.Application.Exceptions
{
    /// <summary>
    /// Thrown when a requested resource is not found. Maps to HTTP 404.
    /// </summary>
    public class NotFoundException : Exception
    {
        public NotFoundException(string message) : base(message) { }
    }
}
