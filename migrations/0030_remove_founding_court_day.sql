-- Remove the unstarted founding court day draft.
DELETE FROM learning_course_versions
WHERE course_id='sandy-founding-court-days' AND state='draft'
  AND NOT EXISTS (SELECT 1 FROM learning_enrolments WHERE course_id='sandy-founding-court-days')
  AND NOT EXISTS (SELECT 1 FROM learning_course_versions WHERE course_id='sandy-founding-court-days' AND state<>'draft');

DELETE FROM learning_courses
WHERE id='sandy-founding-court-days'
  AND NOT EXISTS (SELECT 1 FROM learning_course_versions WHERE course_id='sandy-founding-court-days');
