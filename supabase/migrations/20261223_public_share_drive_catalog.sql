-- Quiz Craft: community share catalog stores metadata only.
-- Question JSON lives in the author's Google Drive file.

ALTER TABLE public.qc_shared_catalog
  ADD COLUMN IF NOT EXISTS drive_file_id text,
  ADD COLUMN IF NOT EXISTS last_checked_at timestamptz;

CREATE INDEX IF NOT EXISTS qc_shared_catalog_drive_file_id_idx
  ON public.qc_shared_catalog (drive_file_id)
  WHERE drive_file_id IS NOT NULL;

COMMENT ON COLUMN public.qc_shared_catalog.drive_file_id IS
  'Google Drive file ID containing the public-share JSON package; never store question payloads in this table.';

COMMENT ON COLUMN public.qc_shared_catalog.last_checked_at IS
  'Last successful nightly accessibility check for the public Drive file.';
