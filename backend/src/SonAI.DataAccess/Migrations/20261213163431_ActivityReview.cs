using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SonAI.DataAccess.Migrations
{
    /// <inheritdoc />
    public partial class ActivityReview : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "EngineerNote",
                table: "FieldActivity",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Quantity",
                table: "FieldActivity",
                type: "numeric(14,3)",
                precision: 14,
                scale: 3,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReviewStatus",
                table: "FieldActivity",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ReviewedAt",
                table: "FieldActivity",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ReviewedById",
                table: "FieldActivity",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReviewerName",
                table: "FieldActivity",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Unit",
                table: "FieldActivity",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "EngineerNote",
                table: "FieldActivity");

            migrationBuilder.DropColumn(
                name: "Quantity",
                table: "FieldActivity");

            migrationBuilder.DropColumn(
                name: "ReviewStatus",
                table: "FieldActivity");

            migrationBuilder.DropColumn(
                name: "ReviewedAt",
                table: "FieldActivity");

            migrationBuilder.DropColumn(
                name: "ReviewedById",
                table: "FieldActivity");

            migrationBuilder.DropColumn(
                name: "ReviewerName",
                table: "FieldActivity");

            migrationBuilder.DropColumn(
                name: "Unit",
                table: "FieldActivity");
        }
    }
}
