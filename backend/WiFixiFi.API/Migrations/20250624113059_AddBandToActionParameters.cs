using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WiFixiFi.API.Migrations
{
    /// <inheritdoc />
    public partial class AddBandToActionParameters : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Band",
                table: "KpiRecords",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "ActionParameters",
                table: "DiagnosisResults",
                type: "jsonb",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Band",
                table: "KpiRecords");

            migrationBuilder.DropColumn(
                name: "ActionParameters",
                table: "DiagnosisResults");
        }
    }
}
