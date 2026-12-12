CREATE TABLE `holdings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`portfolio` text NOT NULL,
	`name` text NOT NULL,
	`ticker` text,
	`security_number` text,
	`quantity` real NOT NULL,
	`avg_cost` real,
	`currency` text DEFAULT 'ILS' NOT NULL,
	`last_price` real,
	`last_price_at` text,
	`last_price_source` text
);
