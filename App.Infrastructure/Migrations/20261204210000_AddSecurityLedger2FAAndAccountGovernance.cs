using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace App.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSecurityLedger2FAAndAccountGovernance : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AccountCode",
                table: "Users",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Bio",
                table: "Users",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Department",
                table: "Users",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "HardwareTokenBound",
                table: "Users",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "HardwareTokenBoundAt",
                table: "Users",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HardwareTokenKeyId",
                table: "Users",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HardwareTokenName",
                table: "Users",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "JobTitle",
                table: "Users",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "ProfilePictureMediaAssetId",
                table: "Users",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Region",
                table: "Users",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Hash",
                table: "SecurityAuditLogs",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PreviousHash",
                table: "SecurityAuditLogs",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<long>(
                name: "SequenceNumber",
                table: "SecurityAuditLogs",
                type: "bigint",
                nullable: false,
                defaultValue: 0L);

            migrationBuilder.AddColumn<string>(
                name: "Hash",
                table: "AuditTrails",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PreviousHash",
                table: "AuditTrails",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<long>(
                name: "SequenceNumber",
                table: "AuditTrails",
                type: "bigint",
                nullable: false,
                defaultValue: 0L);

            migrationBuilder.CreateIndex(
                name: "IX_SecurityAuditLogs_SequenceNumber",
                table: "SecurityAuditLogs",
                column: "SequenceNumber");

            migrationBuilder.CreateIndex(
                name: "IX_AuditTrails_SequenceNumber",
                table: "AuditTrails",
                column: "SequenceNumber");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_SecurityAuditLogs_SequenceNumber",
                table: "SecurityAuditLogs");

            migrationBuilder.DropIndex(
                name: "IX_AuditTrails_SequenceNumber",
                table: "AuditTrails");

            migrationBuilder.DropColumn(
                name: "AccountCode",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "Bio",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "Department",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "HardwareTokenBound",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "HardwareTokenBoundAt",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "HardwareTokenKeyId",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "HardwareTokenName",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "JobTitle",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "ProfilePictureMediaAssetId",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "Region",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "Hash",
                table: "SecurityAuditLogs");

            migrationBuilder.DropColumn(
                name: "PreviousHash",
                table: "SecurityAuditLogs");

            migrationBuilder.DropColumn(
                name: "SequenceNumber",
                table: "SecurityAuditLogs");

            migrationBuilder.DropColumn(
                name: "Hash",
                table: "AuditTrails");

            migrationBuilder.DropColumn(
                name: "PreviousHash",
                table: "AuditTrails");

            migrationBuilder.DropColumn(
                name: "SequenceNumber",
                table: "AuditTrails");
        }
    }
}
