namespace ChurchPlatform.Domain.Identity;

public static class Permissions
{
    public static class Identity
    {
        public const string UsersRead = "identity:users:read";
        public const string UsersManage = "identity:users:manage";
        public const string RolesManage = "identity:roles:manage";
        public const string MinistriesManage = "identity:ministries:manage";
    }

    public static class Communications
    {
        public const string ProjectsRead = "communications:projects:read";
        public const string ProjectsManage = "communications:projects:manage";
        public const string AssetsRead = "communications:assets:read";
        public const string AssetsUpload = "communications:assets:upload";
        public const string AssetsDownload = "communications:assets:download";
        public const string AssetsDelete = "communications:assets:delete";
        public const string MediaCut = "communications:media:cut";
        public const string MediaAlignAudio = "communications:media:align_audio";
        public const string MediaDownloadExternal = "communications:media:download_external";
        public const string TasksRead = "communications:tasks:read";
        public const string TasksManage = "communications:tasks:manage";
    }

    public static class Broadcasting
    {
        public const string LivesRead = "broadcasting:lives:read";
        public const string LivesManage = "broadcasting:lives:manage";
        public const string LivesDelete = "broadcasting:lives:delete";
        public const string AnalyticsRead = "broadcasting:analytics:read";
        public const string AnalyticsRecordManual = "broadcasting:analytics:record_manual";
        public const string PrayersRead = "broadcasting:prayers:read";
        public const string PrayersManage = "broadcasting:prayers:manage";
    }

    public static class Sermons
    {
        public const string CatalogRead = "sermons:catalog:read";
        public const string CatalogManage = "sermons:catalog:manage";
        public const string CatalogDelete = "sermons:catalog:delete";
    }

    public static class Schedules
    {
        public const string CatalogRead = "schedules:catalog:read";
        public const string CatalogManage = "schedules:catalog:manage";
        public const string CatalogDelete = "schedules:catalog:delete";
    }

    public static IReadOnlyList<(string Code, string Module, string Description)> All() =>
    [
        (Identity.UsersRead, "Identity", "View platform users"),
        (Identity.UsersManage, "Identity", "Create, update and deactivate users"),
        (Identity.RolesManage, "Identity", "Manage roles and permission assignments"),
        (Identity.MinistriesManage, "Identity", "Create and configure church ministries"),

        (Communications.ProjectsRead, "Communications", "View media projects and folders"),
        (Communications.ProjectsManage, "Communications", "Create, edit and archive media projects"),
        (Communications.AssetsRead, "Communications", "Browse media library assets"),
        (Communications.AssetsUpload, "Communications", "Upload video, audio, image and document assets"),
        (Communications.AssetsDownload, "Communications", "Download media assets and processed outputs"),
        (Communications.AssetsDelete, "Communications", "Delete media assets from storage"),
        (Communications.MediaCut, "Communications", "Enqueue video and audio cutting jobs"),
        (Communications.MediaAlignAudio, "Communications", "Enqueue audio alignment and loudness normalization jobs"),
        (Communications.MediaDownloadExternal, "Communications", "Enqueue external media downloads into the library"),
        (Communications.TasksRead, "Communications", "View communications coordination tasks"),
        (Communications.TasksManage, "Communications", "Create, assign and update coordination tasks"),

        (Broadcasting.LivesRead, "Broadcasting", "View live broadcasts and archive"),
        (Broadcasting.LivesManage, "Broadcasting", "Create, schedule, edit and operate live broadcasts"),
        (Broadcasting.LivesDelete, "Broadcasting", "Delete draft or archived live broadcasts"),
        (Broadcasting.AnalyticsRead, "Broadcasting", "View broadcast analytics dashboards and export reports"),
        (Broadcasting.AnalyticsRecordManual, "Broadcasting", "Record manual end-of-stream platform metrics"),
        (Broadcasting.PrayersRead, "Broadcasting", "Read prayer requests submitted during live broadcasts"),
        (Broadcasting.PrayersManage, "Broadcasting", "Review and update live prayer request statuses"),

        (Sermons.CatalogRead, "Sermons", "View sermons catalog and series in the admin panel"),
        (Sermons.CatalogManage, "Sermons", "Create, edit, publish, feature and archive sermons and series"),
        (Sermons.CatalogDelete, "Sermons", "Delete sermons and sermon series"),

        (Schedules.CatalogRead, "Schedules", "View church service schedules in the admin panel"),
        (Schedules.CatalogManage, "Schedules", "Create, edit, reorder and toggle church service schedules"),
        (Schedules.CatalogDelete, "Schedules", "Delete church service schedules")
    ];
}
