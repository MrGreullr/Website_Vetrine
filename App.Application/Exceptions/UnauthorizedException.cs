namespace App.Application.Exceptions
{
    /// <summary>
    /// Thrown when the user lacks authentication. Maps to HTTP 401.
    /// </summary>
    public class UnauthorizedException : Exception
    {
        public UnauthorizedException(string message) : base(message) { }
    }
}
