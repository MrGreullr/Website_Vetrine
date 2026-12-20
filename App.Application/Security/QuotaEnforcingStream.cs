using System;
using System.IO;
using System.Threading;
using System.Threading.Tasks;

namespace App.Application.Security
{
    public class QuotaEnforcingStream : Stream
    {
        private readonly Stream _innerStream;
        private readonly long _quotaLimit;
        private long _bytesRead = 0;

        public QuotaEnforcingStream(Stream innerStream, long quotaLimit)
        {
            _innerStream = innerStream ?? throw new ArgumentNullException(nameof(innerStream));
            _quotaLimit = quotaLimit;
        }

        public override async ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default)
        {
            int read = await _innerStream.ReadAsync(buffer, cancellationToken);
            _bytesRead += read;

            if (_bytesRead > _quotaLimit)
            {
                throw new InvalidOperationException($"Upload aborted: Stream exceeded the maximum allowed size of {_quotaLimit} bytes.");
            }

            return read;
        }

        public override int Read(byte[] buffer, int offset, int count)
        {
            int read = _innerStream.Read(buffer, offset, count);
            _bytesRead += read;

            if (_bytesRead > _quotaLimit)
            {
                throw new InvalidOperationException($"Upload aborted: Stream exceeded the maximum allowed size of {_quotaLimit} bytes.");
            }

            return read;
        }

        public override async Task<int> ReadAsync(byte[] buffer, int offset, int count, CancellationToken cancellationToken)
        {
            int read = await _innerStream.ReadAsync(buffer, offset, count, cancellationToken);
            _bytesRead += read;

            if (_bytesRead > _quotaLimit)
            {
                throw new InvalidOperationException($"Upload aborted: Stream exceeded the maximum allowed size of {_quotaLimit} bytes.");
            }

            return read;
        }

        // Pass-through properties and methods
        public override bool CanRead => _innerStream.CanRead;
        public override bool CanSeek => _innerStream.CanSeek;
        public override bool CanWrite => _innerStream.CanWrite;
        public override long Length => _innerStream.Length;
        public override long Position
        {
            get => _innerStream.Position;
            set => _innerStream.Position = value;
        }

        public override void Flush() => _innerStream.Flush();
        public override long Seek(long offset, SeekOrigin origin) => _innerStream.Seek(offset, origin);
        public override void SetLength(long value) => _innerStream.SetLength(value);
        public override void Write(byte[] buffer, int offset, int count) => _innerStream.Write(buffer, offset, count);

        // ADDED: Explicit resource disposal
        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                _innerStream.Dispose();
            }
            base.Dispose(disposing);
        }

        public override async ValueTask DisposeAsync()
        {
            await _innerStream.DisposeAsync();
            GC.SuppressFinalize(this);
            await base.DisposeAsync();
        }
    }
}