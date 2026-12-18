using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddSermonsModule : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "sermons");

            migrationBuilder.CreateTable(
                name: "sermon_series",
                schema: "sermons",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Slug = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    Title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    Description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    ScriptureRange = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    CoverImageUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    Status = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_sermon_series", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "sermons",
                schema: "sermons",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    SeriesId = table.Column<Guid>(type: "uuid", nullable: true),
                    LiveBroadcastId = table.Column<Guid>(type: "uuid", nullable: true),
                    Slug = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    Title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Summary = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    SpeakerName = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    SpeakerRole = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    PreachedOn = table.Column<DateOnly>(type: "date", nullable: false),
                    ScriptureReference = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    BibleBook = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    VideoPlatform = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    VideoUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    VideoEmbedUrl = table.Column<string>(type: "character varying(1200)", maxLength: 1200, nullable: true),
                    AudioUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    ThumbnailUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    StudyGuideUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    KeyQuote = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: false),
                    NotesMarkdown = table.Column<string>(type: "character varying(24000)", maxLength: 24000, nullable: false),
                    TagsJson = table.Column<string>(type: "jsonb", nullable: false),
                    DurationSeconds = table.Column<int>(type: "integer", nullable: true),
                    Status = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    IsFeatured = table.Column<bool>(type: "boolean", nullable: false),
                    PublishedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    ViewCount = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_sermons", x => x.Id);
                    table.ForeignKey(
                        name: "FK_sermons_sermon_series_SeriesId",
                        column: x => x.SeriesId,
                        principalSchema: "sermons",
                        principalTable: "sermon_series",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_sermon_series_MinistryId_Status_DisplayOrder",
                schema: "sermons",
                table: "sermon_series",
                columns: new[] { "MinistryId", "Status", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_sermon_series_Slug",
                schema: "sermons",
                table: "sermon_series",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_sermons_MinistryId_Status_PreachedOn",
                schema: "sermons",
                table: "sermons",
                columns: new[] { "MinistryId", "Status", "PreachedOn" });

            migrationBuilder.CreateIndex(
                name: "IX_sermons_SeriesId_Status_PreachedOn",
                schema: "sermons",
                table: "sermons",
                columns: new[] { "SeriesId", "Status", "PreachedOn" });

            migrationBuilder.CreateIndex(
                name: "IX_sermons_Slug",
                schema: "sermons",
                table: "sermons",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_sermons_Status_IsFeatured",
                schema: "sermons",
                table: "sermons",
                columns: new[] { "Status", "IsFeatured" });

            migrationBuilder.CreateIndex(
                name: "IX_sermons_Status_PreachedOn",
                schema: "sermons",
                table: "sermons",
                columns: new[] { "Status", "PreachedOn" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "sermons",
                schema: "sermons");

            migrationBuilder.DropTable(
                name: "sermon_series",
                schema: "sermons");
        }
    }
}
