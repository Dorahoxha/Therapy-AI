using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend_Net.Migrations
{
    /// <inheritdoc />
    public partial class MoodTestOptionsAndAnswerLink : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "MoodTestResultId",
                table: "MoodTestAnswers",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SelectedOptionId",
                table: "MoodTestAnswers",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "DisplayOrder",
                table: "MoodQuestions",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<bool>(
                name: "IsInverted",
                table: "MoodQuestions",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "MoodQuestionOptions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    MoodQuestionId = table.Column<int>(type: "int", nullable: false),
                    Text = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Value = table.Column<int>(type: "int", nullable: false),
                    DisplayOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MoodQuestionOptions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MoodQuestionOptions_MoodQuestions_MoodQuestionId",
                        column: x => x.MoodQuestionId,
                        principalTable: "MoodQuestions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_MoodTestAnswers_MoodTestResultId",
                table: "MoodTestAnswers",
                column: "MoodTestResultId");

            migrationBuilder.CreateIndex(
                name: "IX_MoodTestAnswers_SelectedOptionId",
                table: "MoodTestAnswers",
                column: "SelectedOptionId");

            migrationBuilder.CreateIndex(
                name: "IX_MoodQuestionOptions_MoodQuestionId",
                table: "MoodQuestionOptions",
                column: "MoodQuestionId");

            migrationBuilder.AddForeignKey(
                name: "FK_MoodTestAnswers_MoodQuestionOptions_SelectedOptionId",
                table: "MoodTestAnswers",
                column: "SelectedOptionId",
                principalTable: "MoodQuestionOptions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_MoodTestAnswers_MoodTestResults_MoodTestResultId",
                table: "MoodTestAnswers",
                column: "MoodTestResultId",
                principalTable: "MoodTestResults",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_MoodTestAnswers_MoodQuestionOptions_SelectedOptionId",
                table: "MoodTestAnswers");

            migrationBuilder.DropForeignKey(
                name: "FK_MoodTestAnswers_MoodTestResults_MoodTestResultId",
                table: "MoodTestAnswers");

            migrationBuilder.DropTable(
                name: "MoodQuestionOptions");

            migrationBuilder.DropIndex(
                name: "IX_MoodTestAnswers_MoodTestResultId",
                table: "MoodTestAnswers");

            migrationBuilder.DropIndex(
                name: "IX_MoodTestAnswers_SelectedOptionId",
                table: "MoodTestAnswers");

            migrationBuilder.DropColumn(
                name: "MoodTestResultId",
                table: "MoodTestAnswers");

            migrationBuilder.DropColumn(
                name: "SelectedOptionId",
                table: "MoodTestAnswers");

            migrationBuilder.DropColumn(
                name: "DisplayOrder",
                table: "MoodQuestions");

            migrationBuilder.DropColumn(
                name: "IsInverted",
                table: "MoodQuestions");
        }
    }
}
