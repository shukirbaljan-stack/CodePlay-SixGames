-- Run in pgAdmin Query Tool connected to the codeplay database.
SELECT current_database(), current_setting('server_version');
SELECT * FROM codeplay.courses ORDER BY id;
SELECT lesson_key, course_id, position, title FROM codeplay.lessons ORDER BY course_id, position;
SELECT lesson_key, position, kind, content FROM codeplay.exercises ORDER BY lesson_key, position;
SELECT login, display_name, xp, streak, daily_goal, last_active FROM codeplay.users ORDER BY login;
SELECT * FROM codeplay.lesson_progress ORDER BY login, lesson_key;
SELECT * FROM codeplay.daily_xp ORDER BY login, activity_date DESC;
SELECT * FROM codeplay.game_records ORDER BY login, game_id;
SELECT login, lesson_key, title, body FROM codeplay.notes ORDER BY login, position;
