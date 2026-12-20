namespace App.Application.Exceptions
{
    /// <summary>
    /// Thrown when request validation fails or business rules are violated. Maps to HTTP 400.
    /// </summary>
    public class ValidationException : Exception
    {
        public ValidationException(string message) : base(message) { }

        public ValidationException(string message, IEnumerable<string> errors) : base(message)
        {
            Errors = errors;
        }

        public IEnumerable<string> Errors { get; } = Array.Empty<string>();
    }
}
