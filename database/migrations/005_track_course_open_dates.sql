ALTER TABLE course_enrollments
  ADD COLUMN last_opened_at TIMESTAMP(6) NULL DEFAULT NULL
  AFTER enrolled_at;
