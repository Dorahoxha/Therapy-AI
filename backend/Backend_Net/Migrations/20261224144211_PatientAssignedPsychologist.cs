using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend_Net.Migrations
{
    /// <inheritdoc />
    public partial class PatientAssignedPsychologist : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "AssignedPsychologistId",
                table: "Patient",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Patient_AssignedPsychologistId",
                table: "Patient",
                column: "AssignedPsychologistId");

            migrationBuilder.AddForeignKey(
                name: "FK_Patient_Psychologists_AssignedPsychologistId",
                table: "Patient",
                column: "AssignedPsychologistId",
                principalTable: "Psychologists",
                principalColumn: "PsychologistId");

            // Existing patients keep the psychologist they already see: latest appointment, otherwise their chat
            migrationBuilder.Sql(@"
UPDATE p SET AssignedPsychologistId = COALESCE(
    (SELECT TOP 1 a.PsychologistId FROM Appointments a WHERE a.PatientId = p.Id AND a.PsychologistId IS NOT NULL ORDER BY a.StartTime DESC),
    (SELECT TOP 1 c.PsychologistId FROM ChatSessions c WHERE c.PatientId = p.Id AND c.PsychologistId IS NOT NULL ORDER BY c.CreatedAt DESC))
FROM Patient p
WHERE p.AssignedPsychologistId IS NULL;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Patient_Psychologists_AssignedPsychologistId",
                table: "Patient");

            migrationBuilder.DropIndex(
                name: "IX_Patient_AssignedPsychologistId",
                table: "Patient");

            migrationBuilder.DropColumn(
                name: "AssignedPsychologistId",
                table: "Patient");
        }
    }
}

