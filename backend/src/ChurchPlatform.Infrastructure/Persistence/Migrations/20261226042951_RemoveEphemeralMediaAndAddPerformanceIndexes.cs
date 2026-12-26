using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class RemoveEphemeralMediaAndAddPerformanceIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "media_jobs",
                schema: "communications");

            migrationBuilder.DropTable(
                name: "media_assets",
                schema: "communications");

            migrationBuilder.CreateIndex(
                name: "IX_sermons_TagsJson",
                schema: "sermons",
                table: "sermons",
                column: "TagsJson")
                .Annotation("Npgsql:IndexMethod", "gin");

            migrationBuilder.CreateIndex(
                name: "IX_live_broadcasts_Status_EndedAtUtc",
                schema: "broadcasting",
                table: "live_broadcasts",
                columns: new[] { "Status", "EndedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_broadcast_metric_snapshots_BroadcastId_CapturedAtUtc",
                schema: "broadcasting",
                table: "broadcast_metric_snapshots",
                columns: new[] { "BroadcastId", "CapturedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_broadcast_engagement_events_BroadcastId_OccurredAtUtc",
                schema: "broadcasting",
                table: "broadcast_engagement_events",
                columns: new[] { "BroadcastId", "OccurredAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_sermons_TagsJson",
                schema: "sermons",
                table: "sermons");

            migrationBuilder.DropIndex(
                name: "IX_live_broadcasts_Status_EndedAtUtc",
                schema: "broadcasting",
                table: "live_broadcasts");

            migrationBuilder.DropIndex(
                name: "IX_broadcast_metric_snapshots_BroadcastId_CapturedAtUtc",
                schema: "broadcasting",
                table: "broadcast_metric_snapshots");

            migrationBuilder.DropIndex(
                name: "IX_broadcast_engagement_events_BroadcastId_OccurredAtUtc",
                schema: "broadcasting",
                table: "broadcast_engagement_events");

            migrationBuilder.CreateTable(
                name: "media_assets",
                schema: "communications",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    MediaProjectId = table.Column<Guid>(type: "uuid", nullable: true),
                    AssetType = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    ContentType = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    DurationSeconds = table.Column<double>(type: "double precision", nullable: true),
                    FileName = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    SizeBytes = table.Column<long>(type: "bigint", nullable: false),
                    Status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    StorageKey = table.Column<string>(type: "character varying(512)", maxLength: 512, nullable: false),
                    Tags = table.Column<string[]>(type: "text[]", nullable: false),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_media_assets", x => x.Id);
                    table.ForeignKey(
                        name: "FK_media_assets_media_projects_MediaProjectId",
                        column: x => x.MediaProjectId,
                        principalSchema: "communications",
                        principalTable: "media_projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "media_jobs",
                schema: "communications",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    OutputAssetId = table.Column<Guid>(type: "uuid", nullable: true),
                    SecondaryAssetId = table.Column<Guid>(type: "uuid", nullable: true),
                    SourceAssetId = table.Column<Guid>(type: "uuid", nullable: true),
                    CompletedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    ErrorMessage = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    JobType = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    MediaProjectId = table.Column<Guid>(type: "uuid", nullable: true),
                    MinistryId = table.Column<Guid>(type: "uuid", nullable: false),
                    ParametersJson = table.Column<string>(type: "jsonb", nullable: false),
                    ProgressPercentage = table.Column<int>(type: "integer", nullable: false),
                    StartedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    Status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    UpdatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_media_jobs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_media_jobs_media_assets_OutputAssetId",
                        column: x => x.OutputAssetId,
                        principalSchema: "communications",
                        principalTable: "media_assets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_media_jobs_media_assets_SecondaryAssetId",
                        column: x => x.SecondaryAssetId,
                        principalSchema: "communications",
                        principalTable: "media_assets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_media_jobs_media_assets_SourceAssetId",
                        column: x => x.SourceAssetId,
                        principalSchema: "communications",
                        principalTable: "media_assets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_media_assets_MediaProjectId",
                schema: "communications",
                table: "media_assets",
                column: "MediaProjectId");

            migrationBuilder.CreateIndex(
                name: "IX_media_assets_MinistryId_MediaProjectId_AssetType",
                schema: "communications",
                table: "media_assets",
                columns: new[] { "MinistryId", "MediaProjectId", "AssetType" });

            migrationBuilder.CreateIndex(
                name: "IX_media_assets_StorageKey",
                schema: "communications",
                table: "media_assets",
                column: "StorageKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_media_jobs_MinistryId_MediaProjectId",
                schema: "communications",
                table: "media_jobs",
                columns: new[] { "MinistryId", "MediaProjectId" });

            migrationBuilder.CreateIndex(
                name: "IX_media_jobs_MinistryId_Status_CreatedAtUtc",
                schema: "communications",
                table: "media_jobs",
                columns: new[] { "MinistryId", "Status", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_media_jobs_OutputAssetId",
                schema: "communications",
                table: "media_jobs",
                column: "OutputAssetId");

            migrationBuilder.CreateIndex(
                name: "IX_media_jobs_SecondaryAssetId",
                schema: "communications",
                table: "media_jobs",
                column: "SecondaryAssetId");

            migrationBuilder.CreateIndex(
                name: "IX_media_jobs_SourceAssetId",
                schema: "communications",
                table: "media_jobs",
                column: "SourceAssetId");
        }
    }
}
