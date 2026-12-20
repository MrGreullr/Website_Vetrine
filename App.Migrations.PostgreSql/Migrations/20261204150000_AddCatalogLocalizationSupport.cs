using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace App.Migrations.PostgreSql.Migrations
{
    /// <inheritdoc />
    public partial class AddCatalogLocalizationSupport : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TranslationsJson",
                table: "CatalogItems",
                type: "text",
                nullable: false,
                defaultValue: "{}");

            migrationBuilder.AddColumn<string>(
                name: "TranslationsJson",
                table: "ItemVariants",
                type: "text",
                nullable: false,
                defaultValue: "{}");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TranslationsJson",
                table: "CatalogItems");

            migrationBuilder.DropColumn(
                name: "TranslationsJson",
                table: "ItemVariants");
        }
    }
}
