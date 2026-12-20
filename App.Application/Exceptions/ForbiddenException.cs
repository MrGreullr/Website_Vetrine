namespace App.Application.Exceptions
{
    /// <summary>
    /// Thrown when the user is authenticated but lacks permission. Maps to HTTP 403.
    /// </summary>
    public class ForbiddenException : Exception
    {
        public ForbiddenException(string message) : base(message) { }
    }
}
