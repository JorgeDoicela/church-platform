export const PERMISSIONS = {
  identity: {
    usersRead: 'identity:users:read',
    usersManage: 'identity:users:manage',
    rolesManage: 'identity:roles:manage',
    ministriesManage: 'identity:ministries:manage'
  },
  communications: {
    projectsRead: 'communications:projects:read',
    projectsManage: 'communications:projects:manage',
    assetsRead: 'communications:assets:read',
    assetsUpload: 'communications:assets:upload',
    assetsDownload: 'communications:assets:download',
    assetsDelete: 'communications:assets:delete',
    mediaCut: 'communications:media:cut',
    mediaAlignAudio: 'communications:media:align_audio',
    mediaDownloadExternal: 'communications:media:download_external',
    tasksRead: 'communications:tasks:read',
    tasksManage: 'communications:tasks:manage'
  },
  broadcasting: {
    livesRead: 'broadcasting:lives:read',
    livesManage: 'broadcasting:lives:manage',
    livesDelete: 'broadcasting:lives:delete',
    analyticsRead: 'broadcasting:analytics:read',
    analyticsRecordManual: 'broadcasting:analytics:record_manual',
    prayersRead: 'broadcasting:prayers:read',
    prayersManage: 'broadcasting:prayers:manage'
  },
  sermons: {
    catalogRead: 'sermons:catalog:read',
    catalogManage: 'sermons:catalog:manage',
    catalogDelete: 'sermons:catalog:delete'
  },
  schedules: {
    catalogRead: 'schedules:catalog:read',
    catalogManage: 'schedules:catalog:manage',
    catalogDelete: 'schedules:catalog:delete'
  }
} as const;
