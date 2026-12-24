using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddUserUsername : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Username",
                schema: "identity",
                table: "users",
                type: "character varying(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.Sql("""
                WITH base_usernames AS (
                    SELECT
                        "Id",
                        left(lower(split_part("Email", '@', 1)), 90) AS base_name,
                        row_number() OVER (
                            PARTITION BY lower(split_part("Email", '@', 1))
                            ORDER BY "CreatedAtUtc", "Id"
                        ) AS rn
                    FROM identity.users
                )
                UPDATE identity.users u
                SET "Username" = CASE
                    WHEN b.rn = 1 THEN b.base_name
                    ELSE b.base_name || b.rn::text
                END
                FROM base_usernames b
                WHERE u."Id" = b."Id" AND (u."Username" IS NULL OR u."Username" = '');
                """);

            migrationBuilder.CreateIndex(
                name: "IX_users_Username",
                schema: "identity",
                table: "users",
                column: "Username",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_users_Username",
                schema: "identity",
                table: "users");

            migrationBuilder.DropColumn(
                name: "Username",
                schema: "identity",
                table: "users");
        }
    }
}
