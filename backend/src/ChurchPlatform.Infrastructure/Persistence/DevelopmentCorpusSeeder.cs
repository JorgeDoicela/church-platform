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
            speakerName: "Equipo Pastoral",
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
            speakerName: "Equipo Pastoral",
            speakerRole: "Pastor",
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
            speakerName: "Equipo Pastoral",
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
            speakerName: "Equipo Pastoral",
            speakerRole: "Anciano",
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
            speakerName: "Equipo Pastoral",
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
