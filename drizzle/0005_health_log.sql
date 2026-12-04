CREATE TABLE `health_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date` text NOT NULL,
	`sleep_hours` real,
	`steps` integer,
	`resting_hr` integer,
	`hrv` real,
	`raw` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `health_log_date_unique` ON `health_log` (`date`);