using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace SonAI.DataAccess.Migrations
{
    /// <inheritdoc />
    public partial class SatelliteHealth : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "FieldSatelliteObservation",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    FieldId = table.Column<int>(type: "integer", nullable: false),
                    Date = table.Column<DateOnly>(type: "date", nullable: false),
                    Ndvi = table.Column<double>(type: "double precision", nullable: false),
                    Ndre = table.Column<double>(type: "double precision", nullable: false),
                    Ndmi = table.Column<double>(type: "double precision", nullable: false),
                    ClearRatio = table.Column<double>(type: "double precision", nullable: false),
                    NdviPng = table.Column<byte[]>(type: "bytea", nullable: true),
                    NdrePng = table.Column<byte[]>(type: "bytea", nullable: true),
                    NdmiPng = table.Column<byte[]>(type: "bytea", nullable: true),
                    South = table.Column<double>(type: "double precision", nullable: true),
                    West = table.Column<double>(type: "double precision", nullable: true),
                    North = table.Column<double>(type: "double precision", nullable: true),
                    East = table.Column<double>(type: "double precision", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FieldSatelliteObservation", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FieldSatelliteObservation_Field_FieldId",
                        column: x => x.FieldId,
                        principalTable: "Field",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "FieldSatelliteState",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    FieldId = table.Column<int>(type: "integer", nullable: false),
                    LastCheckedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    LastSuccessAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    LastError = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FieldSatelliteState", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FieldSatelliteState_Field_FieldId",
                        column: x => x.FieldId,
                        principalTable: "Field",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_FieldSatelliteObservation_FieldId_Date",
                table: "FieldSatelliteObservation",
                columns: new[] { "FieldId", "Date" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FieldSatelliteState_FieldId",
                table: "FieldSatelliteState",
                column: "FieldId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "FieldSatelliteObservation");

            migrationBuilder.DropTable(
                name: "FieldSatelliteState");
        }
    }
}
