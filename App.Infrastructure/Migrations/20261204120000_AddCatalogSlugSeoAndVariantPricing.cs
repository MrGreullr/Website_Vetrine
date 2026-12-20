using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace App.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddCatalogSlugSeoAndVariantPricing : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DiscountText",
                table: "CatalogItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "HasDiscount",
                table: "CatalogItems",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "SeoDescription",
                table: "CatalogItems",
                type: "nvarchar(320)",
                maxLength: 320,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoKeywords",
                table: "CatalogItems",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "[]");

            migrationBuilder.AddColumn<string>(
                name: "Slug",
                table: "CatalogItems",
                type: "nvarchar(255)",
                maxLength: 255,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateIndex(
                name: "IX_CatalogItems_Slug",
                table: "CatalogItems",
                column: "Slug");

            migrationBuilder.AddColumn<string>(
                name: "DiscountText",
                table: "ItemVariants",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "HasDiscount",
                table: "ItemVariants",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<decimal>(
                name: "OriginalPrice",
                table: "ItemVariants",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_CatalogItems_Slug",
                table: "CatalogItems");

            migrationBuilder.DropColumn(
                name: "DiscountText",
                table: "CatalogItems");

            migrationBuilder.DropColumn(
                name: "HasDiscount",
                table: "CatalogItems");

            migrationBuilder.DropColumn(
                name: "SeoDescription",
                table: "CatalogItems");

            migrationBuilder.DropColumn(
                name: "SeoKeywords",
                table: "CatalogItems");

            migrationBuilder.DropColumn(
                name: "Slug",
                table: "CatalogItems");

            migrationBuilder.DropColumn(
                name: "DiscountText",
                table: "ItemVariants");

            migrationBuilder.DropColumn(
                name: "HasDiscount",
                table: "ItemVariants");

            migrationBuilder.DropColumn(
                name: "OriginalPrice",
                table: "ItemVariants");
        }
    }
}
