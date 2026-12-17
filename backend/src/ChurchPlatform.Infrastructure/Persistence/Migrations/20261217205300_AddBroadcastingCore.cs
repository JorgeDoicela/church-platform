using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddBroadcastingCore : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "broadcasting");

            migrationBuilder.CreateTable(
                name: "live_broadcasts",
                schema: "broadcasting",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    MediaProjectId = table.Column<Guid>(type: "uuid", nullable: true),
                    Slug = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    Title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: false),
                    SpeakerName = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    SeriesName = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    ScriptureReference = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    SermonNotesMarkdown = table.Column<string>(type: "character varying(16000)", maxLength: 16000, nullable: false),
                    ThumbnailUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    Status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    IsFeatured = table.Column<bool>(type: "boolean", nullable: false),
                    PrayerRequestsEnabled = table.Column<bool>(type: "boolean", nullable: false),
                    ScheduledStartUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    ActualStartUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    EndedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    ChaptersJson = table.Column<string>(type: "jsonb", nullable: false),
                    CtasJson = table.Column<string>(type: "jsonb", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_live_broadcasts", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "broadcast_platform_links",
                schema: "broadcasting",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    BroadcastId = table.Column<Guid>(type: "uuid", nullable: false),
                    Platform = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    OriginalUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    EmbedUrl = table.Column<string>(type: "character varying(1200)", maxLength: 1200, nullable: true),
                    ExternalVideoId = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: true),
                    SupportsEmbed = table.Column<bool>(type: "boolean", nullable: false),
                    IsPrimary = table.Column<bool>(type: "boolean", nullable: false),
                    ChatEnabled = table.Column<bool>(type: "boolean", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_broadcast_platform_links", x => x.Id);
                    table.ForeignKey(
                        name: "FK_broadcast_platform_links_live_broadcasts_BroadcastId",
                        column: x => x.BroadcastId,
                        principalSchema: "broadcasting",
                        principalTable: "live_broadcasts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_broadcast_platform_links_BroadcastId_DisplayOrder",
                schema: "broadcasting",
                table: "broadcast_platform_links",
                columns: new[] { "BroadcastId", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_broadcast_platform_links_BroadcastId_Platform",
                schema: "broadcasting",
                table: "broadcast_platform_links",
                columns: new[] { "BroadcastId", "Platform" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_live_broadcasts_MinistryId_Status_CreatedAtUtc",
                schema: "broadcasting",
                table: "live_broadcasts",
                columns: new[] { "MinistryId", "Status", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_live_broadcasts_Slug",
                schema: "broadcasting",
                table: "live_broadcasts",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_live_broadcasts_Status_ScheduledStartUtc",
                schema: "broadcasting",
                table: "live_broadcasts",
                columns: new[] { "Status", "ScheduledStartUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "broadcast_platform_links",
                schema: "broadcasting");

            migrationBuilder.DropTable(
                name: "live_broadcasts",
                schema: "broadcasting");
        }
    }
}
