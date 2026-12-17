using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChurchPlatform.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddBroadcastingAnalytics : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "broadcast_engagement_events",
                schema: "broadcasting",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    BroadcastId = table.Column<Guid>(type: "uuid", nullable: false),
                    EventType = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Platform = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: true),
                    SessionHash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    DeviceType = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    UtmSource = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    UtmCampaign = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    ReferrerHost = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: true),
                    MetadataJson = table.Column<string>(type: "jsonb", nullable: false),
                    OccurredAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_broadcast_engagement_events", x => x.Id);
                    table.ForeignKey(
                        name: "FK_broadcast_engagement_events_live_broadcasts_BroadcastId",
                        column: x => x.BroadcastId,
                        principalSchema: "broadcasting",
                        principalTable: "live_broadcasts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "broadcast_metric_snapshots",
                schema: "broadcasting",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    BroadcastId = table.Column<Guid>(type: "uuid", nullable: false),
                    Platform = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Source = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    CapturedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    ConcurrentViewers = table.Column<int>(type: "integer", nullable: false),
                    TotalViews = table.Column<int>(type: "integer", nullable: false),
                    LikesCount = table.Column<int>(type: "integer", nullable: false),
                    CommentsCount = table.Column<int>(type: "integer", nullable: false),
                    SharesCount = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_broadcast_metric_snapshots", x => x.Id);
                    table.ForeignKey(
                        name: "FK_broadcast_metric_snapshots_live_broadcasts_BroadcastId",
                        column: x => x.BroadcastId,
                        principalSchema: "broadcasting",
                        principalTable: "live_broadcasts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_broadcast_engagement_events_BroadcastId_EventType_OccurredA~",
                schema: "broadcasting",
                table: "broadcast_engagement_events",
                columns: new[] { "BroadcastId", "EventType", "OccurredAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_broadcast_engagement_events_BroadcastId_SessionHash",
                schema: "broadcasting",
                table: "broadcast_engagement_events",
                columns: new[] { "BroadcastId", "SessionHash" });

            migrationBuilder.CreateIndex(
                name: "IX_broadcast_metric_snapshots_BroadcastId_Platform_CapturedAtU~",
                schema: "broadcasting",
                table: "broadcast_metric_snapshots",
                columns: new[] { "BroadcastId", "Platform", "CapturedAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "broadcast_engagement_events",
                schema: "broadcasting");

            migrationBuilder.DropTable(
                name: "broadcast_metric_snapshots",
                schema: "broadcasting");
        }
    }
}
