namespace ChurchPlatform.Domain.Sermons;

public enum SermonStatus
{
    Draft = 0,
    Published = 1,
    Archived = 2
}

public enum SermonSeriesStatus
{
    Active = 0,
    Completed = 1,
    Archived = 2
}

public enum SermonVideoPlatform
{
    None = 0,
    YouTube = 1,
    Vimeo = 2,
    Facebook = 3,
    Other = 4
}
