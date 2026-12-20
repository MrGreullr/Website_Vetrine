using FluentAssertions;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Formats.Png;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.PixelFormats;
using System;
using System.IO;
using System.Threading.Tasks;
using App.Infrastructure.Services.Media;
using Xunit;

namespace App.Unit_Tests.Infrastructure.Media;

public class ImageCompressionHelperTests
{
    private static MemoryStream CreateTestImageStream(int width, int height, string format = "png")
    {
        using var image = new Image<Rgba32>(width, height);
        // Fill image with test pixels so encoder works with non-empty buffer
        for (int y = 0; y < Math.Min(height, 50); y++)
        {
            for (int x = 0; x < Math.Min(width, 50); x++)
            {
                image[x, y] = new Rgba32((byte)(x % 255), (byte)(y % 255), 180, 255);
            }
        }

        var ms = new MemoryStream();
        switch (format.ToLowerInvariant())
        {
            case "jpeg":
            case "jpg":
                image.SaveAsJpeg(ms, new JpegEncoder());
                break;
            case "webp":
                image.SaveAsWebp(ms, new WebpEncoder());
                break;
            default:
                image.SaveAsPng(ms, new PngEncoder());
                break;
        }

        ms.Position = 0;
        return ms;
    }

    [Fact]
    public async Task ProcessImageAsync_LargeLandscapeImage_ScalesProportionallyTo1920x1080_AndConvertsToWebp()
    {
        // 4K 16:9 Landscape
        using var inputStream = CreateTestImageStream(3840, 2160, "jpeg");

        var outputStream = await ImageCompressionHelper.ProcessImageAsync(inputStream, 1920, 1080, 90);

        using (outputStream)
        {
            outputStream.Position.Should().Be(0);
            using var resultImage = await Image.LoadAsync(outputStream);

            resultImage.Width.Should().Be(1920);
            resultImage.Height.Should().Be(1080);
            resultImage.Metadata.DecodedImageFormat.Should().Be(WebpFormat.Instance);
        }
    }

    [Fact]
    public async Task ProcessImageAsync_LargePortraitImage_ScalesProportionallyTo1080x1920()
    {
        // 4K 9:16 Portrait (Mobile vertical capture or vertical blueprint)
        using var inputStream = CreateTestImageStream(2160, 3840, "png");

        var outputStream = await ImageCompressionHelper.ProcessImageAsync(inputStream, 1920, 1080, 90);

        using (outputStream)
        {
            using var resultImage = await Image.LoadAsync(outputStream);

            resultImage.Width.Should().Be(1080);
            resultImage.Height.Should().Be(1920);
            resultImage.Metadata.DecodedImageFormat.Should().Be(WebpFormat.Instance);
        }
    }

    [Fact]
    public async Task ProcessImageAsync_4x3LandscapeImage_MaintainsAspectRatioInside1920x1080()
    {
        // 4000x3000 (4:3 aspect ratio)
        using var inputStream = CreateTestImageStream(4000, 3000, "jpeg");

        var outputStream = await ImageCompressionHelper.ProcessImageAsync(inputStream, 1920, 1080, 90);

        using (outputStream)
        {
            using var resultImage = await Image.LoadAsync(outputStream);

            // Bounded by height 1080 -> 1080 * (4/3) = 1440
            resultImage.Width.Should().Be(1440);
            resultImage.Height.Should().Be(1080);
        }
    }

    [Fact]
    public async Task ProcessImageAsync_SmallImage_PreservesDimensionsWithoutUpscaling()
    {
        // 800x600 (well within 1920x1080)
        using var inputStream = CreateTestImageStream(800, 600, "png");

        var outputStream = await ImageCompressionHelper.ProcessImageAsync(inputStream, 1920, 1080, 90);

        using (outputStream)
        {
            using var resultImage = await Image.LoadAsync(outputStream);

            resultImage.Width.Should().Be(800);
            resultImage.Height.Should().Be(600);
            resultImage.Metadata.DecodedImageFormat.Should().Be(WebpFormat.Instance);
        }
    }

    [Fact]
    public async Task ProcessImageAsync_StripsExifMetadata()
    {
        using var inputStream = CreateTestImageStream(1200, 800, "jpeg");

        var outputStream = await ImageCompressionHelper.ProcessImageAsync(inputStream, 1920, 1080, 90);

        using (outputStream)
        {
            using var resultImage = await Image.LoadAsync(outputStream);
            resultImage.Metadata.ExifProfile.Should().BeNull();
        }
    }

    [Fact]
    public async Task ProcessImageAsync_ConvertsWebpSourceToOptimizedWebp()
    {
        using var inputStream = CreateTestImageStream(2560, 1440, "webp");

        var outputStream = await ImageCompressionHelper.ProcessImageAsync(inputStream, 1920, 1080, 90);

        using (outputStream)
        {
            using var resultImage = await Image.LoadAsync(outputStream);
            resultImage.Width.Should().Be(1920);
            resultImage.Height.Should().Be(1080);
            resultImage.Metadata.DecodedImageFormat.Should().Be(WebpFormat.Instance);
        }
    }

    [Theory]
    [InlineData(0, 1080, 90)]
    [InlineData(-10, 1080, 90)]
    [InlineData(1920, 0, 90)]
    [InlineData(1920, -5, 90)]
    [InlineData(1920, 1080, 0)]
    [InlineData(1920, 1080, 101)]
    public async Task ProcessImageAsync_InvalidArguments_ThrowsArgumentOutOfRangeException(int maxWidth, int maxHeight, int quality)
    {
        using var inputStream = CreateTestImageStream(100, 100, "png");

        Func<Task> act = async () => await ImageCompressionHelper.ProcessImageAsync(inputStream, maxWidth, maxHeight, quality);

        await act.Should().ThrowAsync<ArgumentOutOfRangeException>();
    }

    [Fact]
    public async Task ProcessImageAsync_NonImageStream_ThrowsInvalidOperationException()
    {
        var corruptedBytes = new byte[] { 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08 };
        using var inputStream = new MemoryStream(corruptedBytes);

        Func<Task> act = async () => await ImageCompressionHelper.ProcessImageAsync(inputStream, 1920, 1080, 90);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*not a valid image format*");
    }

    [Fact]
    public async Task ProcessImageAsync_LegacySingleMaxDimensionOverload_WorksCorrectly()
    {
        using var inputStream = CreateTestImageStream(2400, 1600, "png");

        var outputStream = await ImageCompressionHelper.ProcessImageAsync(inputStream, 1920);

        using (outputStream)
        {
            using var resultImage = await Image.LoadAsync(outputStream);
            resultImage.Width.Should().Be(1920);
            resultImage.Height.Should().Be(1280);
            resultImage.Metadata.DecodedImageFormat.Should().Be(WebpFormat.Instance);
        }
    }
}
