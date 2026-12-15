using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CRM.AlMohtaref.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class MoveConfigurationIdToQuestionSheet : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Questions_QuestionConfigurations_ConfigurationId",
                table: "Questions");

            migrationBuilder.DropIndex(
                name: "IX_Questions_ConfigurationId",
                table: "Questions");

            migrationBuilder.DropColumn(
                name: "ConfigurationId",
                table: "Questions");

            migrationBuilder.AddColumn<Guid>(
                name: "ConfigurationId",
                table: "QuestionSheets",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_QuestionSheets_ConfigurationId",
                table: "QuestionSheets",
                column: "ConfigurationId");

            migrationBuilder.AddForeignKey(
                name: "FK_QuestionSheets_QuestionConfigurations_ConfigurationId",
                table: "QuestionSheets",
                column: "ConfigurationId",
                principalTable: "QuestionConfigurations",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_QuestionSheets_QuestionConfigurations_ConfigurationId",
                table: "QuestionSheets");

            migrationBuilder.DropIndex(
                name: "IX_QuestionSheets_ConfigurationId",
                table: "QuestionSheets");

            migrationBuilder.DropColumn(
                name: "ConfigurationId",
                table: "QuestionSheets");

            migrationBuilder.AddColumn<Guid>(
                name: "ConfigurationId",
                table: "Questions",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Questions_ConfigurationId",
                table: "Questions",
                column: "ConfigurationId");

            migrationBuilder.AddForeignKey(
                name: "FK_Questions_QuestionConfigurations_ConfigurationId",
                table: "Questions",
                column: "ConfigurationId",
                principalTable: "QuestionConfigurations",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
