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
  }
} as const;
