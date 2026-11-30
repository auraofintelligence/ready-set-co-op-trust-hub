ALTER TABLE learning_course_versions ADD COLUMN audience TEXT NOT NULL DEFAULT 'group'
  CHECK (audience IN ('group','account'));

CREATE TRIGGER learning_course_audience_preserve
BEFORE UPDATE OF audience ON learning_course_versions
WHEN OLD.state <> 'draft' AND NEW.audience <> OLD.audience
BEGIN SELECT RAISE(ABORT, 'Released course audience is versioned'); END;

UPDATE learning_course_versions SET audience='account', edit_version=edit_version+1
WHERE state='draft' AND revision=1 AND audience='group' AND course_id IN (
  SELECT id FROM learning_courses WHERE site_id='ready-setco-training' AND id GLOB 'intro-*'
);
