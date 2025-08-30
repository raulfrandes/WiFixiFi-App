using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace WiFixiFi.API.Migrations
{
    /// <inheritdoc />
    public partial class AddKpiRecordTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "KpiRecords",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<string>(type: "text", nullable: false),
                    Timestamp = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    DiagnosisResultId = table.Column<int>(type: "integer", nullable: true),
                    SignalStrengthDbm = table.Column<int>(type: "integer", nullable: false),
                    SnrDb = table.Column<double>(type: "double precision", nullable: false),
                    ChannelDensityPercent = table.Column<double>(type: "double precision", nullable: false),
                    ThroughputMbps = table.Column<double>(type: "double precision", nullable: false),
                    JitterMs = table.Column<double>(type: "double precision", nullable: false),
                    PacketLossPercent = table.Column<double>(type: "double precision", nullable: false),
                    BandwidthUtilizationPercent = table.Column<double>(type: "double precision", nullable: false),
                    RetransmissionRatePercent = table.Column<double>(type: "double precision", nullable: false),
                    LatencyMs = table.Column<double>(type: "double precision", nullable: false),
                    InterPacketArrivalMs = table.Column<double>(type: "double precision", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_KpiRecords", x => x.Id);
                    table.ForeignKey(
                        name: "FK_KpiRecords_DiagnosisResults_DiagnosisResultId",
                        column: x => x.DiagnosisResultId,
                        principalTable: "DiagnosisResults",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_KpiRecords_DiagnosisResultId",
                table: "KpiRecords",
                column: "DiagnosisResultId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "KpiRecords");
        }
    }
}
