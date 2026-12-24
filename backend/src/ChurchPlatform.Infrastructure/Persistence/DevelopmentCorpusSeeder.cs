using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Schedules;
using ChurchPlatform.Domain.Sermons;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ChurchPlatform.Infrastructure.Persistence;

public sealed class DevelopmentCorpusSeeder(
    ApplicationDbContext dbContext,
    ILogger<DevelopmentCorpusSeeder> logger)
{
    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        var ministry = await dbContext.Ministries
            .FirstOrDefaultAsync(m => m.Code == "communications", cancellationToken);

        if (ministry is null)
        {
            logger.LogWarning("DevelopmentCorpusSeeder skipped: 'communications' ministry does not exist yet.");
            return;
        }

        const string featuredNavidadCover = "/images/uploads/sermons/2026/12/la-navidad-es-de-todos-y-por-todos.webp";
        const string featuredTitle = "La Navidad es de Todos y por Todos";
        const string featuredSummary = "«Os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor». Una exposición sobre Lucas 2:4-20, la humildad de la encarnación y las buenas nuevas de gran gozo para todo el pueblo.";
        const string featuredQuote = "No temáis; porque he aquí os doy nuevas de gran gozo, que será para todo el pueblo.";
        const string featuredNotes = """
            # 1. El cumplimiento soberano en Belén (vv. 4-7)
            - Dios gobierna la historia para cumplir Sus promesas en el lugar y tiempo exactos.
            - El Rey de gloria nace en humildad, envuelto en pañales y acostado en un pesebre.

            # 2. Buenas nuevas de gran gozo para todo el pueblo (vv. 8-14)
            - El anuncio angelical llega primero a pastores sencillos en el campo.
            > Que os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor.
            - La paz verdadera brota de la obra reconciliadora de Cristo para gloria de Dios.

            # 3. Respuesta de fe, testimonio y adoración (vv. 15-20)
            - Los pastores acuden con prontitud, comprueban la Palabra y comparten lo que oyeron y vieron.
            - María guarda y medita estas verdades en su corazón.
            """;

        if (await dbContext.Sermons.AnyAsync(cancellationToken))
        {
            var existingFeatured = await dbContext.Sermons
                .FirstOrDefaultAsync(
                    s => s.Slug == "la-luz-que-disipa-nuestras-tinieblas" || s.Slug == "la-navidad-es-de-todos-y-por-todos",
                    cancellationToken);

            if (existingFeatured is not null && existingFeatured.Title != featuredTitle)
            {
                var lukeSeriesExisting = await dbContext.SermonSeries
                    .FirstOrDefaultAsync(s => s.MinistryId == ministry.Id && s.Slug == "el-evangelio-segun-lucas", cancellationToken);

                existingFeatured.UpdateDetails(
                    featuredTitle,
                    featuredSummary,
                    "Pastor Adrián Muñoz",
                    "Pastor",
                    new DateOnly(2026, 12, 14),
                    "Lucas 2:4-20",
                    "Lucas",
                    "https://www.youtube.com/live/p4GRD8Kw09A",
                    existingFeatured.AudioUrl,
                    featuredNavidadCover,
                    existingFeatured.StudyGuideUrl,
                    featuredQuote,
                    featuredNotes,
                    "[\"navidad\",\"evangelio\",\"encarnacion\",\"lucas\"]",
                    2760,
                    lukeSeriesExisting?.Id ?? existingFeatured.SeriesId,
                    existingFeatured.LiveBroadcastId);

                await dbContext.SaveChangesAsync(cancellationToken);
                logger.LogInformation("Updated featured development sermon to '{Title}' (Lucas 2:4-20).", featuredTitle);
            }

            await NormalizeLegacySpeakersAsync(ministry.Id, cancellationToken);
            await SeedUpcomingLiveAndSermonAsync(ministry.Id, cancellationToken);
            await SeedDefaultSchedulesAsync(ministry.Id, cancellationToken);
            return;
        }

        var existingSeries = await dbContext.SermonSeries
            .Where(s => s.MinistryId == ministry.Id)
            .ToDictionaryAsync(s => s.Slug, cancellationToken);

        var firstJohnSeries = GetOrCreateSeries(
            existingSeries,
            ministry.Id,
            "1 Juan: Comunión en la Luz",
            "Exposición versículo a versículo sobre la comunión genuina con Dios, la verdad apostólica y el amor fraternal en la iglesia local.",
            "1 Juan 1-5",
            "/images/landing/community/15-biblia-pulpito-coliseo.webp",
            SermonSeriesStatus.Active,
            displayOrder: 1);

        var hebrewsSeries = GetOrCreateSeries(
            existingSeries,
            ministry.Id,
            "Carta a los Hebreos: La Supremacía de Cristo",
            "Un recorrido expositivo por la superioridad de Cristo como Hijo, Sumo Sacerdote fiel y mediador del nuevo pacto.",
            "Hebreos 1-13",
            "/images/landing/sermon-1.webp",
            SermonSeriesStatus.Active,
            displayOrder: 2);

        var lukeSeries = GetOrCreateSeries(
            existingSeries,
            ministry.Id,
            "El Evangelio según Lucas",
            "Estudio histórico y teológico de la vida, ministerio, cruz y resurrección de Jesucristo para fortalecer la certeza de nuestra fe.",
            "Lucas 1-24",
            "/images/landing/sermon-3.webp",
            SermonSeriesStatus.Completed,
            displayOrder: 3);

        var now = DateTimeOffset.UtcNow;

        var featuredSermon = Sermon.Create(
            ministryId: ministry.Id,
            title: featuredTitle,
            summary: featuredSummary,
            speakerName: "Pastor Adrián Muñoz",
            speakerRole: "Pastor",
            preachedOn: new DateOnly(2026, 12, 14),
            scriptureReference: "Lucas 2:4-20",
            bibleBook: "Lucas",
            videoUrl: "https://www.youtube.com/live/p4GRD8Kw09A",
            audioUrl: null,
            thumbnailUrl: featuredNavidadCover,
            studyGuideUrl: null,
            keyQuote: featuredQuote,
            notesMarkdown: featuredNotes,
            tagsJson: "[\"navidad\",\"evangelio\",\"encarnacion\",\"lucas\"]",
            durationSeconds: 2760,
            seriesId: lukeSeries.Id);
        featuredSermon.Publish(now.AddDays(-11));
        featuredSermon.SetFeatured(true);

        var hebrews8 = Sermon.Create(
            ministryId: ministry.Id,
            title: "Un nuevo pacto y una mejor relación con Dios",
            summary: "Un recorrido por las promesas cumplidas en Cristo y la seguridad de acercarnos con confianza al trono de la gracia bajo el nuevo pacto.",
            speakerName: "Pastor Adrián Muñoz",
            speakerRole: "Pastor",
            preachedOn: new DateOnly(2026, 11, 29),
            scriptureReference: "Hebreos 8:1-13",
            bibleBook: "Hebreos",
            videoUrl: null,
            audioUrl: null,
            thumbnailUrl: "/images/landing/sermon-1.webp",
            studyGuideUrl: null,
            keyQuote: "En Cristo tenemos un ministerio superior, mediador de un mejor pacto establecido sobre mejores promesas.",
            notesMarkdown: """
                # 1. Un Sumo Sacerdote sentado a la diestra de la Majestad (vv. 1-5)
                - A diferencia del sacerdocio levítico, la obra de Cristo es definitiva y celestial.

                # 2. Las promesas del Nuevo Pacto (vv. 6-12)
                - La ley escrita en la mente y en el corazón por obra del Espíritu Santo.
                - Perdón completo y definitivo de las iniquidades.
                > Porque seré propicio a sus injusticias, y nunca más me acordaré de sus pecados.
                """,
            tagsJson: "[\"nuevo-pacto\",\"gracia\",\"cristo\",\"hebreos\"]",
            durationSeconds: 2880,
            seriesId: hebrewsSeries.Id);
        hebrews8.Publish(now.AddDays(-19));

        var hebrews7 = Sermon.Create(
            ministryId: ministry.Id,
            title: "Cristo, nuestro sumo sacerdote fiel",
            summary: "La suficiencia de la obra intercesora de Cristo según el orden de Melquisedec y cómo transforma nuestra vida diaria de adoración y servicio.",
            speakerName: "Alex Rodrigo",
            speakerRole: "Predicador",
            preachedOn: new DateOnly(2026, 11, 22),
            scriptureReference: "Hebreos 7:1-19",
            bibleBook: "Hebreos",
            videoUrl: null,
            audioUrl: null,
            thumbnailUrl: "/images/landing/sermon-2.webp",
            studyGuideUrl: null,
            keyQuote: "Por lo cual puede también salvar perpetuamente a los que por Él se acercan a Dios.",
            notesMarkdown: """
                # 1. La figura de Melquisedec (vv. 1-10)
                - Rey de justicia y rey de paz, señalando hacia el sacerdocio eterno de Cristo.

                # 2. Una mejor esperanza para acercarnos a Dios (vv. 11-19)
                - La ley señaló nuestra necesidad; Cristo cumplió perfectamente la justicia que nos acerca al Padre.
                """,
            tagsJson: "[\"sacerdocio\",\"intercesion\",\"fe\",\"hebreos\"]",
            durationSeconds: 2640,
            seriesId: hebrewsSeries.Id);
        hebrews7.Publish(now.AddDays(-26));

        var luke23 = Sermon.Create(
            ministryId: ministry.Id,
            title: "Gracia redentora en la cruz",
            summary: "Reflexión sobre el evangelio, el perdón inmerecido y la esperanza viva que sustenta a toda la congregación desde el Calvario.",
            speakerName: "Pastor Adrián Muñoz",
            speakerRole: "Pastor",
            preachedOn: new DateOnly(2026, 11, 15),
            scriptureReference: "Lucas 23:33-43",
            bibleBook: "Lucas",
            videoUrl: null,
            audioUrl: null,
            thumbnailUrl: "/images/landing/sermon-3.webp",
            studyGuideUrl: null,
            keyQuote: "De cierto te digo que hoy estarás conmigo en el paraíso.",
            notesMarkdown: """
                # 1. El perdón que brota de la cruz (v. 34)
                - Aun en medio del rechazo, Cristo intercede por pecadores.

                # 2. Dos respuestas frente al mismo Salvador (vv. 39-43)
                - La fe arrepentida descansa únicamente en la misericordia del Rey crucificado.
                """,
            tagsJson: "[\"evangelio\",\"cruz\",\"gracia\",\"perdon\"]",
            durationSeconds: 3060,
            seriesId: lukeSeries.Id);
        luke23.Publish(now.AddDays(-33));

        var firstJohn2 = Sermon.Create(
            ministryId: ministry.Id,
            title: "Caminando en obediencia y amor genuino",
            summary: "Cómo el conocimiento verdadero de Cristo se refleja en guardar Sus mandamientos y amar concretamente a nuestros hermanos.",
            speakerName: "Alex Rodrigo",
            speakerRole: "Predicador",
            preachedOn: new DateOnly(2026, 12, 14),
            scriptureReference: "1 Juan 2:1-11",
            bibleBook: "1 Juan",
            videoUrl: null,
            audioUrl: null,
            thumbnailUrl: "/images/landing/community/12-biblia-pulpito-adoracion.webp",
            studyGuideUrl: null,
            keyQuote: "El que dice que permanece en Él, debe andar como Él anduvo.",
            notesMarkdown: """
                # 1. Abogado tenemos para con el Padre (vv. 1-2)
                - Jesucristo el justo es la propiciación por nuestros pecados.

                # 2. La prueba de la obediencia y el amor (vv. 3-11)
                - Guardar Su Palabra no es carga legalista, sino fruto de conocer Su amor.
                """,
            tagsJson: "[\"obediencia\",\"amor\",\"comunion\",\"1-juan\"]",
            durationSeconds: 2520,
            seriesId: firstJohnSeries.Id);
        firstJohn2.Publish(now.AddDays(-4));

        var draftSermon = Sermon.Create(
            ministryId: ministry.Id,
            title: "La certeza de la fe en tiempos de prueba",
            summary: "Borrador de estudio expositivo sobre la fe bíblica como convicción firme en las promesas de Dios.",
            speakerName: "Pastor Adrián Muñoz",
            speakerRole: "Pastor",
            preachedOn: new DateOnly(2026, 12, 21),
            scriptureReference: "Hebreos 11:1-6",
            bibleBook: "Hebreos",
            videoUrl: null,
            audioUrl: null,
            thumbnailUrl: "/images/landing/community/07-auditorio-soberano-senor.webp",
            studyGuideUrl: null,
            keyQuote: "Es, pues, la fe la certeza de lo que se espera, la convicción de lo que no se ve.",
            notesMarkdown: """
                # Borrador de preparación
                - Revisar introducción histórica de Hebreos 11.
                - Añadir enlace de YouTube al finalizar el culto dominical.
                """,
            tagsJson: "[\"fe\",\"esperanza\",\"hebreos\"]",
            durationSeconds: null,
            seriesId: hebrewsSeries.Id);

        await dbContext.Sermons.AddRangeAsync(
            [featuredSermon, hebrews8, hebrews7, luke23, firstJohn2, draftSermon],
            cancellationToken);

        await dbContext.SaveChangesAsync(cancellationToken);

        logger.LogInformation("Development sermon corpus seeded (3 series, 6 sermons: 5 published, 1 draft).");

        await SeedUpcomingLiveAndSermonAsync(ministry.Id, cancellationToken);
        await SeedDefaultSchedulesAsync(ministry.Id, cancellationToken);
    }

    private async Task NormalizeLegacySpeakersAsync(Guid ministryId, CancellationToken cancellationToken)
    {
        var legacySermons = await dbContext.Sermons
            .Where(s => s.MinistryId == ministryId && s.SpeakerName == "Equipo Pastoral")
            .ToListAsync(cancellationToken);

        var alexSlugs = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "cristo-nuestro-sumo-sacerdote-fiel",
            "caminando-en-obediencia-y-amor-genuino"
        };

        var changed = false;

        foreach (var sermon in legacySermons)
        {
            var isAlex = alexSlugs.Contains(sermon.Slug);
            sermon.UpdateDetails(
                sermon.Title,
                sermon.Summary,
                isAlex ? "Alex Rodrigo" : "Pastor Adrián Muñoz",
                isAlex ? "Predicador" : "Pastor",
                sermon.PreachedOn,
                sermon.ScriptureReference,
                sermon.BibleBook,
                sermon.VideoUrl,
                sermon.AudioUrl,
                sermon.ThumbnailUrl,
                sermon.StudyGuideUrl,
                sermon.KeyQuote,
                sermon.NotesMarkdown,
                sermon.TagsJson,
                sermon.DurationSeconds,
                sermon.SeriesId,
                sermon.LiveBroadcastId);
            changed = true;
        }

        var legacyBroadcasts = await dbContext.LiveBroadcasts
            .Where(b => b.MinistryId == ministryId && b.SpeakerName == "Equipo Pastoral")
            .ToListAsync(cancellationToken);

        foreach (var broadcast in legacyBroadcasts)
        {
            broadcast.UpdateDetails(
                broadcast.Title,
                broadcast.Description,
                "Pastor Adrián Muñoz",
                broadcast.SeriesName,
                broadcast.ScriptureReference,
                broadcast.SermonNotesMarkdown,
                broadcast.ThumbnailUrl,
                broadcast.ScheduledStartUtc,
                broadcast.PrayerRequestsEnabled,
                broadcast.IsFeatured,
                broadcast.MediaProjectId);
            changed = true;
        }

        if (changed)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            logger.LogInformation(
                "Normalized legacy 'Equipo Pastoral' speakers in development corpus ({Sermons} sermons, {Broadcasts} broadcasts).",
                legacySermons.Count,
                legacyBroadcasts.Count);
        }
    }

    private async Task SeedUpcomingLiveAndSermonAsync(Guid ministryId, CancellationToken cancellationToken)
    {
        const string upcomingSlug = "que-es-la-navidad";
        const string upcomingTitle = "¿Qué es la Navidad?";
        const string upcomingCover = "/images/uploads/sermons/2026/12/que-es-la-navidad.webp";
        const string upcomingDescription =
            "«Y aquel Verbo fue hecho carne, y habitó entre nosotros». Acompáñanos en nuestro culto dominical en vivo a las 8:00 AM para meditar en Juan 1:9-14 sobre la luz verdadera y el significado bíblico de la Navidad.";
        const string upcomingQuote =
            "Y aquel Verbo fue hecho carne, y habitó entre nosotros (y vimos su gloria, gloria como del unigénito del Padre), lleno de gracia y de verdad.";
        const string upcomingNotes = """
            # 1. La Luz verdadera que viene al mundo (vv. 9-11)
            - Jesucristo es la luz verdadera que alumbra a todo hombre.
            - Aunque el mundo por Él fue hecho, el mundo no le conoció; a los suyos vino, y los suyos no le recibieron.

            # 2. El privilegio de ser hechos hijos de Dios (vv. 12-13)
            - A todos los que le recibieron, a los que creen en Su nombre, les dio potestad de ser hechos hijos de Dios.
            - El nuevo nacimiento no es obra humana, sino obra soberana de Dios.

            # 3. El Verbo hecho carne, lleno de gracia y verdad (v. 14)
            > Y aquel Verbo fue hecho carne, y habitó entre nosotros (y vimos su gloria, gloria como del unigénito del Padre), lleno de gracia y de verdad.
            - La Navidad celebra la encarnación del Hijo eterno de Dios que puso Su morada entre nosotros para nuestra redención.
            """;

        // Próximo domingo 8:00 AM (Quito, Ecuador, UTC-5 = 13:00 UTC)
        var scheduledStartUtc = ComputeNextSundayServiceUtc(DateTimeOffset.UtcNow);

        var broadcast = await dbContext.LiveBroadcasts
            .FirstOrDefaultAsync(b => b.MinistryId == ministryId && b.Slug == upcomingSlug, cancellationToken);

        var changed = false;

        if (broadcast is null)
        {
            broadcast = LiveBroadcast.Create(
                ministryId: ministryId,
                title: upcomingTitle,
                description: upcomingDescription,
                speakerName: "Pastor Adrián Muñoz",
                seriesName: "El Evangelio según Juan",
                scriptureReference: "Juan 1:9-14",
                thumbnailUrl: upcomingCover,
                scheduledStartUtc: scheduledStartUtc,
                prayerRequestsEnabled: true,
                customSlug: upcomingSlug);

            broadcast.UpdateDetails(
                title: upcomingTitle,
                description: upcomingDescription,
                speakerName: "Pastor Adrián Muñoz",
                seriesName: "El Evangelio según Juan",
                scriptureReference: "Juan 1:9-14",
                sermonNotesMarkdown: upcomingNotes,
                thumbnailUrl: upcomingCover,
                scheduledStartUtc: scheduledStartUtc,
                prayerRequestsEnabled: true,
                isFeatured: true,
                mediaProjectId: null);

            await dbContext.LiveBroadcasts.AddAsync(broadcast, cancellationToken);
            changed = true;
            logger.LogInformation(
                "Scheduled live broadcast '{Title}' seeded for {ScheduledStartUtc} (8:00 AM UTC-5).",
                upcomingTitle,
                scheduledStartUtc);
        }
        else if (broadcast.Status == BroadcastStatus.Scheduled
            && (!broadcast.ScheduledStartUtc.HasValue || broadcast.ScheduledStartUtc.Value <= DateTimeOffset.UtcNow))
        {
            broadcast.Schedule(scheduledStartUtc);
            changed = true;
        }

        if (await SeedEndedBroadcastArchiveCorpusAsync(ministryId, cancellationToken))
        {
            changed = true;
        }

        var sermonExists = await dbContext.Sermons
            .AnyAsync(s => s.MinistryId == ministryId && s.Slug == upcomingSlug, cancellationToken);

        if (!sermonExists)
        {
            var upcomingSermon = Sermon.Create(
                ministryId: ministryId,
                title: upcomingTitle,
                summary: upcomingDescription,
                speakerName: "Pastor Adrián Muñoz",
                speakerRole: "Pastor",
                preachedOn: new DateOnly(2026, 12, 20),
                scriptureReference: "Juan 1:9-14",
                bibleBook: "Juan",
                videoUrl: null,
                audioUrl: null,
                thumbnailUrl: upcomingCover,
                studyGuideUrl: null,
                keyQuote: upcomingQuote,
                notesMarkdown: upcomingNotes,
                tagsJson: "[\"navidad\",\"encarnacion\",\"evangelio\",\"juan\"]",
                durationSeconds: null,
                seriesId: null,
                liveBroadcastId: broadcast.Id,
                customSlug: upcomingSlug);

            await dbContext.Sermons.AddAsync(upcomingSermon, cancellationToken);
            changed = true;
            logger.LogInformation("Upcoming sermon draft '{Title}' (Juan 1:9-14) seeded in corpus.", upcomingTitle);
        }

        if (changed)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
    }

    private static DateTimeOffset ComputeNextSundayServiceUtc(DateTimeOffset nowUtc)
    {
        var quitoOffset = TimeSpan.FromHours(-5);
        var nowQuito = nowUtc.ToOffset(quitoOffset);
        var daysUntilSunday = ((int)DayOfWeek.Sunday - (int)nowQuito.DayOfWeek + 7) % 7;
        var candidateQuito = new DateTimeOffset(
            nowQuito.Year,
            nowQuito.Month,
            nowQuito.Day,
            8,
            0,
            0,
            quitoOffset).AddDays(daysUntilSunday);

        if (candidateQuito <= nowQuito)
        {
            candidateQuito = candidateQuito.AddDays(7);
        }

        return candidateQuito.ToUniversalTime();
    }

    private async Task<bool> SeedEndedBroadcastArchiveCorpusAsync(Guid ministryId, CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;

        var existingSlugs = await dbContext.LiveBroadcasts
            .Where(b => b.MinistryId == ministryId)
            .Select(b => b.Slug)
            .ToHashSetAsync(StringComparer.OrdinalIgnoreCase, cancellationToken);

        var archiveEntries = new[]
        {
            new
            {
                Slug = "la-navidad-es-de-todos-y-por-todos",
                Title = "La Navidad es de Todos y por Todos",
                Description = "«Os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor». Exposición sobre Lucas 2:4-20, la humildad de la encarnación y las buenas nuevas de gran gozo para todo el pueblo.",
                Speaker = "Pastor Adrián Muñoz",
                Series = "El Evangelio según Lucas",
                Scripture = "Lucas 2:4-20",
                Thumbnail = "/images/uploads/sermons/2026/12/la-navidad-es-de-todos-y-por-todos.webp",
                YouTubeUrl = "https://www.youtube.com/live/p4GRD8Kw09A",
                DaysAgo = 7,
                DurationMinutes = 95,
                Notes = "# 1. El cumplimiento soberano en Belén (vv. 4-7)\n- Dios gobierna la historia para cumplir Sus promesas.\n\n# 2. Buenas nuevas de gran gozo (vv. 8-14)\n- La paz verdadera brota de la obra reconciliadora de Cristo."
            },
            new
            {
                Slug = "caminando-en-obediencia-y-amor-genuino",
                Title = "Caminando en obediencia y amor genuino",
                Description = "Cómo el conocimiento verdadero de Cristo se refleja en guardar Sus mandamientos y amar concretamente a nuestros hermanos en la iglesia local.",
                Speaker = "Alex Rodrigo",
                Series = "1 Juan: Comunión en la Luz",
                Scripture = "1 Juan 2:1-11",
                Thumbnail = "/images/landing/community/12-biblia-pulpito-adoracion.webp",
                YouTubeUrl = "https://www.youtube.com/live/p4GRD8Kw09A",
                DaysAgo = 14,
                DurationMinutes = 88,
                Notes = "# 1. Abogado tenemos para con el Padre (vv. 1-2)\n- Jesucristo el justo es la propiciación por nuestros pecados.\n\n# 2. La prueba de la obediencia y el amor (vv. 3-11)\n- Guardar Su Palabra es fruto de conocer Su amor."
            },
            new
            {
                Slug = "un-nuevo-pacto-y-una-mejor-relacion-con-dios",
                Title = "Un nuevo pacto y una mejor relación con Dios",
                Description = "Un recorrido expositivo por las promesas cumplidas en Cristo y la seguridad de acercarnos con confianza al trono de la gracia bajo el nuevo pacto.",
                Speaker = "Pastor Adrián Muñoz",
                Series = "Carta a los Hebreos",
                Scripture = "Hebreos 8:1-13",
                Thumbnail = "/images/landing/sermon-1.webp",
                YouTubeUrl = "https://www.youtube.com/live/p4GRD8Kw09A",
                DaysAgo = 21,
                DurationMinutes = 92,
                Notes = "# 1. Un Sumo Sacerdote sentado a la diestra de la Majestad (vv. 1-5)\n- La obra de Cristo es definitiva y celestial.\n\n# 2. Las promesas del Nuevo Pacto (vv. 6-12)\n- Perdón completo y definitivo de las iniquidades."
            },
            new
            {
                Slug = "cristo-nuestro-sumo-sacerdote-fiel",
                Title = "Cristo, nuestro sumo sacerdote fiel",
                Description = "La suficiencia de la obra intercesora de Cristo según el orden de Melquisedec y cómo transforma nuestra vida diaria de adoración y servicio.",
                Speaker = "Alex Rodrigo",
                Series = "Carta a los Hebreos",
                Scripture = "Hebreos 7:1-19",
                Thumbnail = "/images/landing/sermon-2.webp",
                YouTubeUrl = "https://www.youtube.com/live/p4GRD8Kw09A",
                DaysAgo = 28,
                DurationMinutes = 86,
                Notes = "# 1. La figura de Melquisedec (vv. 1-10)\n- Rey de justicia y rey de paz, señalando el sacerdocio eterno de Cristo.\n\n# 2. Una mejor esperanza (vv. 11-19)\n- Cristo cumplió perfectamente la justicia que nos acerca al Padre."
            },
            new
            {
                Slug = "gracia-redentora-en-la-cruz",
                Title = "Gracia redentora en la cruz",
                Description = "Reflexión sobre el evangelio, el perdón inmerecido y la esperanza viva que sustenta a toda la congregación desde el Calvario.",
                Speaker = "Pastor Adrián Muñoz",
                Series = "El Evangelio según Lucas",
                Scripture = "Lucas 23:33-43",
                Thumbnail = "/images/landing/sermon-3.webp",
                YouTubeUrl = "https://www.youtube.com/live/p4GRD8Kw09A",
                DaysAgo = 35,
                DurationMinutes = 94,
                Notes = "# 1. El perdón que brota de la cruz (v. 34)\n- Aun en medio del rechazo, Cristo intercede por pecadores.\n\n# 2. Dos respuestas frente al mismo Salvador (vv. 39-43)\n- La fe arrepentida descansa únicamente en la misericordia del Rey crucificado."
            },
            new
            {
                Slug = "noche-de-adoracion-y-oracion-congregacional",
                Title = "Noche de Adoración y Oración Congregacional",
                Description = "Tiempo especial de alabanza, lectura de los Salmos e intercesión comunitaria junto a toda la familia de la Iglesia Bautista Soberano Señor.",
                Speaker = "Pastor Adrián Muñoz",
                Series = "Noches de Adoración",
                Scripture = "Salmo 100:1-5",
                Thumbnail = "/images/landing/community/03-auditorio-adoracion-amplio.webp",
                YouTubeUrl = "https://www.youtube.com/live/p4GRD8Kw09A",
                DaysAgo = 42,
                DurationMinutes = 80,
                Notes = "# Gratitud y adoración al Señor\n- Entrad por sus puertas con acción de gracias, por sus atrios con alabanza."
            }
        };

        var added = 0;

        foreach (var item in archiveEntries)
        {
            if (existingSlugs.Contains(item.Slug))
            {
                continue;
            }

            var startedAt = now.AddDays(-item.DaysAgo).AddHours(-2);
            var endedAt = startedAt.AddMinutes(item.DurationMinutes);

            var endedBroadcast = LiveBroadcast.Create(
                ministryId: ministryId,
                title: item.Title,
                description: item.Description,
                speakerName: item.Speaker,
                seriesName: item.Series,
                scriptureReference: item.Scripture,
                thumbnailUrl: item.Thumbnail,
                scheduledStartUtc: startedAt,
                prayerRequestsEnabled: false,
                customSlug: item.Slug);

            endedBroadcast.UpdateDetails(
                title: item.Title,
                description: item.Description,
                speakerName: item.Speaker,
                seriesName: item.Series,
                scriptureReference: item.Scripture,
                sermonNotesMarkdown: item.Notes,
                thumbnailUrl: item.Thumbnail,
                scheduledStartUtc: startedAt,
                prayerRequestsEnabled: false,
                isFeatured: false,
                mediaProjectId: null);

            var ytUrl = BroadcastUrl.Parse(item.YouTubeUrl, LivePlatform.YouTube);
            endedBroadcast.UpsertPlatformLink(ytUrl, isPrimary: true, chatEnabled: false, displayOrder: 1);
            endedBroadcast.GoLive(startedAt);
            endedBroadcast.End(endedAt);

            await dbContext.LiveBroadcasts.AddAsync(endedBroadcast, cancellationToken);
            added++;
        }

        if (added > 0)
        {
            logger.LogInformation("Seeded {Count} ended live broadcasts in /envivo archive corpus.", added);
            return true;
        }

        return false;
    }

    private async Task SeedDefaultSchedulesAsync(Guid ministryId, CancellationToken cancellationToken)
    {
        if (await dbContext.ServiceSchedules.AnyAsync(cancellationToken))
        {
            return;
        }

        ServiceSchedule[] defaults =
        [
            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Servicio Dominical — Primer Servicio",
                badge: "Primer servicio",
                description: "Adoración congregacional, lectura de las Escrituras y predicación bíblica expositiva en un ambiente familiar.",
                dayOfWeek: DayOfWeek.Sunday,
                startTime: new TimeOnly(8, 0),
                endTime: new TimeOnly(10, 0),
                durationMinutes: 120,
                modality: ScheduleModality.InPerson,
                location: "Auditorio Principal · IBSS",
                meetingUrl: null,
                audienceNote: "Todos bienvenidos · 2 servicios dominicales",
                isActive: true,
                showInHeroSummary: true,
                displayOrder: 1),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Servicio Dominical — Segundo Servicio",
                badge: "Segundo servicio",
                description: "Misma enseñanza expositiva y tiempo de comunión para quienes prefieren asistir en el horario de media mañana.",
                dayOfWeek: DayOfWeek.Sunday,
                startTime: new TimeOnly(11, 0),
                endTime: new TimeOnly(13, 0),
                durationMinutes: 120,
                modality: ScheduleModality.InPerson,
                location: "Auditorio Principal · IBSS",
                meetingUrl: null,
                audienceNote: "Todos bienvenidos · Ideal para familias y visitantes",
                isActive: true,
                showInHeroSummary: true,
                displayOrder: 2),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Oración",
                badge: "Oración",
                description: "Tiempo semanal de oración congregacional en línea para interceder juntos por la iglesia y las familias.",
                dayOfWeek: DayOfWeek.Monday,
                startTime: new TimeOnly(20, 0),
                endTime: null,
                durationMinutes: 60,
                modality: ScheduleModality.Online,
                location: "Por Zoom",
                meetingUrl: null,
                audienceNote: "Reunión virtual por Zoom · Todos bienvenidos",
                isActive: true,
                showInHeroSummary: false,
                displayOrder: 3),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Oración",
                badge: "Oración",
                description: "Reunión presencial de mitad de semana para orar en comunidad y meditar juntos en la Palabra.",
                dayOfWeek: DayOfWeek.Wednesday,
                startTime: new TimeOnly(18, 30),
                endTime: null,
                durationMinutes: 90,
                modality: ScheduleModality.InPerson,
                location: "Templo Principal · IBSS",
                meetingUrl: null,
                audienceNote: "Presencial · Entrada libre sin registro previo",
                isActive: true,
                showInHeroSummary: true,
                displayOrder: 4),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Reunión de Mujeres",
                badge: "Mujeres",
                description: "Espacio semanal de enseñanza bíblica, comunión y oración diseñado para las mujeres de la iglesia.",
                dayOfWeek: DayOfWeek.Friday,
                startTime: new TimeOnly(18, 30),
                endTime: null,
                durationMinutes: 90,
                modality: ScheduleModality.Online,
                location: "Por Zoom",
                meetingUrl: null,
                audienceNote: "Por Zoom · Abierto a mujeres de la congregación e invitadas",
                isActive: true,
                showInHeroSummary: false,
                displayOrder: 5),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Reunión de Varones",
                badge: "Varones",
                description: "Encuentro presencial de formación bíblica, oración y edificación mutua para los varones de la iglesia.",
                dayOfWeek: DayOfWeek.Friday,
                startTime: new TimeOnly(19, 0),
                endTime: null,
                durationMinutes: 90,
                modality: ScheduleModality.InPerson,
                location: "Templo Principal · IBSS",
                meetingUrl: null,
                audienceNote: "Presencial · Varones de la congregación e invitados",
                isActive: true,
                showInHeroSummary: false,
                displayOrder: 6),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Reunión de Jóvenes",
                badge: "Jóvenes",
                description: "Encuentro semanal de adoración, estudio bíblico relevante y comunión cristiana para jóvenes.",
                dayOfWeek: DayOfWeek.Saturday,
                startTime: new TimeOnly(15, 0),
                endTime: null,
                durationMinutes: 120,
                modality: ScheduleModality.InPerson,
                location: "Templo Principal · IBSS",
                meetingUrl: null,
                audienceNote: "Presencial · Todos los jóvenes son bienvenidos",
                isActive: true,
                showInHeroSummary: false,
                displayOrder: 7)
        ];

        await dbContext.ServiceSchedules.AddRangeAsync(defaults, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Default church service schedules seeded ({Count} weekly meetings).", defaults.Length);
    }

    private SermonSeries GetOrCreateSeries(
        Dictionary<string, SermonSeries> existing,
        Guid ministryId,
        string title,
        string description,
        string scriptureRange,
        string coverImageUrl,
        SermonSeriesStatus status,
        int displayOrder)
    {
        var slug = SermonSeries.GenerateSlug(title);
        if (existing.TryGetValue(slug, out var found))
        {
            return found;
        }

        var created = SermonSeries.Create(
            ministryId,
            title,
            description,
            scriptureRange,
            coverImageUrl,
            displayOrder);

        if (status != SermonSeriesStatus.Active)
        {
            created.Update(title, description, scriptureRange, coverImageUrl, status, displayOrder);
        }

        dbContext.SermonSeries.Add(created);
        existing[created.Slug] = created;
        return created;
    }
}
