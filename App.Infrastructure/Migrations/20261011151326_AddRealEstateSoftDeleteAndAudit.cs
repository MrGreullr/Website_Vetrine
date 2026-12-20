using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace App.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddRealEstateSoftDeleteAndAudit : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ItemVariants_MediaAssets_BlueprintMediaAssetId",
                table: "ItemVariants");

            migrationBuilder.DropForeignKey(
                name: "FK_ItemVariants_MediaAssets_CoverImageMediaAssetId",
                table: "ItemVariants");

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "CatalogItems",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "CatalogItems",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "CatalogItems",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "ItemVariants",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "ItemVariants",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "ItemVariants",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddForeignKey(
                name: "FK_ItemVariants_MediaAssets_BlueprintMediaAssetId",
                table: "ItemVariants",
                column: "BlueprintMediaAssetId",
                principalTable: "MediaAssets",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ItemVariants_MediaAssets_CoverImageMediaAssetId",
                table: "ItemVariants",
                column: "CoverImageMediaAssetId",
                principalTable: "MediaAssets",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ItemVariants_MediaAssets_BlueprintMediaAssetId",
                table: "ItemVariants");

            migrationBuilder.DropForeignKey(
                name: "FK_ItemVariants_MediaAssets_CoverImageMediaAssetId",
                table: "ItemVariants");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "CatalogItems");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "CatalogItems");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "CatalogItems");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "ItemVariants");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "ItemVariants");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "ItemVariants");

            migrationBuilder.AddForeignKey(
                name: "FK_ItemVariants_MediaAssets_BlueprintMediaAssetId",
                table: "ItemVariants",
                column: "BlueprintMediaAssetId",
                principalTable: "MediaAssets",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_ItemVariants_MediaAssets_CoverImageMediaAssetId",
                table: "ItemVariants",
                column: "CoverImageMediaAssetId",
                principalTable: "MediaAssets",
                principalColumn: "Id");
        }
    }
}
