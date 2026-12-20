using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.Processing;
using System.IO;
using System.Threading.Tasks;
using System;

namespace App.Infrastructure.Services.Media
{
    public static class ImageCompressionHelper
    {
        public const int DefaultMaxWidth = 1600;
        public const int DefaultMaxHeight = 1200;
        public const int DefaultQuality = 78;

        /// <summary>
        /// Processes any uploaded picture stream:
        /// 1. Corrects physical orientation based on EXIF before stripping metadata.
        /// 2. Strips EXIF and GPS metadata for privacy & security.
        /// 3. Resizes proportionally only if dimensions exceed maxWidth x maxHeight (maintaining aspect ratio, orientation-aware).
        /// 4. Converts to high-efficiency WebP preserving 90% picture quality (default).
        /// </summary>
        public static async Task<Stream> ProcessImageAsync(
            Stream inputStream,
            int maxWidth = DefaultMaxWidth,
            int maxHeight = DefaultMaxHeight,
            int quality = DefaultQuality)
        {
            if (maxWidth <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(maxWidth), "Maximum width must be greater than zero.");
            }

            if (maxHeight <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(maxHeight), "Maximum height must be greater than zero.");
            }

            if (quality is < 1 or > 100)
            {
                throw new ArgumentOutOfRangeException(nameof(quality), "Quality must be between 1 and 100.");
            }

            if (inputStream.CanSeek)
            {
                inputStream.Position = 0;
            }

            Image image;
            try
            {
                image = await Image.LoadAsync(inputStream);
            }
            catch (UnknownImageFormatException)
            {
                throw new InvalidOperationException("The uploaded file is not a valid image format.");
            }

            using (image)
            {
                // 1. Correct physical orientation based on EXIF before stripping metadata
                image.Mutate(x => x.AutoOrient());

                // 2. Security/Privacy: Strip EXIF and GPS metadata
                image.Metadata.ExifProfile = null;

                // 3. Orientation-aware target dimensions (e.g. 1920x1080 for landscape, 1080x1920 for portrait)
                int targetMaxWidth = maxWidth;
                int targetMaxHeight = maxHeight;

                if (image.Height > image.Width && maxHeight < maxWidth)
                {
                    targetMaxWidth = maxHeight;
                    targetMaxHeight = maxWidth;
                }

                // 4. Resize proportionally only if dimensions exceed the target box (no upscaling)
                if (image.Width > targetMaxWidth || image.Height > targetMaxHeight)
                {
                    var options = new ResizeOptions
                    {
                        Size = new Size(targetMaxWidth, targetMaxHeight),
                        Mode = ResizeMode.Max
                    };
                    image.Mutate(x => x.Resize(options));
                }

                // 5. Save as WebP with BestQuality perceptual encoding
                var outputStream = new MemoryStream();
                await image.SaveAsWebpAsync(outputStream, new WebpEncoder
                {
                    Quality = quality,
                    FileFormat = WebpFileFormatType.Lossy,
                    Method = WebpEncodingMethod.BestQuality,
                    TransparentColorMode = WebpTransparentColorMode.Preserve
                });

                outputStream.Position = 0;
                return outputStream;
            }
        }

        /// <summary>
        /// Backward-compatible overload for callers passing a single maxDimension.
        /// </summary>
        public static Task<Stream> ProcessImageAsync(Stream inputStream, int maxDimension)
        {
            return ProcessImageAsync(inputStream, maxDimension, maxDimension, DefaultQuality);
        }
    }
}
