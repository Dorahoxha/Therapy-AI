using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend_Net.Migrations
{
    /// <inheritdoc />
    public partial class MindfulnessMediaAndProgress : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "AudioUrl",
                table: "MindfulnessExercises",
                newName: "ThumbnailUrl");

            migrationBuilder.AddColumn<int>(
                name: "ActualDurationSeconds",
                table: "MindfulSessions",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CompletionPercent",
                table: "MindfulSessions",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsPublished",
                table: "MindfulnessExercises",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "MediaProvider",
                table: "MindfulnessExercises",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "MediaType",
                table: "MindfulnessExercises",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "MediaUrl",
                table: "MindfulnessExercises",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ActualDurationSeconds",
                table: "MindfulSessions");

            migrationBuilder.DropColumn(
                name: "CompletionPercent",
                table: "MindfulSessions");

            migrationBuilder.DropColumn(
                name: "IsPublished",
                table: "MindfulnessExercises");

            migrationBuilder.DropColumn(
                name: "MediaProvider",
                table: "MindfulnessExercises");

            migrationBuilder.DropColumn(
                name: "MediaType",
                table: "MindfulnessExercises");

            migrationBuilder.DropColumn(
                name: "MediaUrl",
                table: "MindfulnessExercises");

            migrationBuilder.RenameColumn(
                name: "ThumbnailUrl",
                table: "MindfulnessExercises",
                newName: "AudioUrl");
        }
    }
}
