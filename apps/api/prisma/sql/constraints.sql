-- Endurecimiento opcional del esquema: restricciones CHECK que Prisma 6 no
-- expresa de forma nativa. Ejecutar UNA VEZ después de `prisma migrate dev`.
--
--   psql "$DATABASE_URL" -f apps/api/prisma/sql/constraints.sql
--
-- Son idempotentes gracias a los bloques DO / IF NOT EXISTS.

-- 1) resources: coherencia entre `kind` y (`url` | `attachmentId`)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'resources_kind_payload_chk') THEN
    ALTER TABLE resources ADD CONSTRAINT resources_kind_payload_chk CHECK (
      (kind = 'LINK'    AND url IS NOT NULL) OR
      (kind = 'ARCHIVO' AND "attachmentId" IS NOT NULL)
    );
  END IF;
END $$;

-- 2) youtube_music_links: posición dentro de 1..5
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'music_position_range_chk') THEN
    ALTER TABLE youtube_music_links ADD CONSTRAINT music_position_range_chk
      CHECK (position BETWEEN 1 AND 5);
  END IF;
END $$;

-- 3) agenda_events: hora fin no anterior a la de inicio (cuando ambas existen)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'agenda_time_order_chk') THEN
    ALTER TABLE agenda_events ADD CONSTRAINT agenda_time_order_chk CHECK (
      "startTime" IS NULL OR "endTime" IS NULL OR "endTime" >= "startTime"
    );
  END IF;
END $$;

-- 4) tasks: minutos no negativos
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tasks_minutes_nonneg_chk') THEN
    ALTER TABLE tasks ADD CONSTRAINT tasks_minutes_nonneg_chk CHECK (
      "actualMinutes" >= 0 AND ("estimatedMinutes" IS NULL OR "estimatedMinutes" >= 0)
    );
  END IF;
END $$;
