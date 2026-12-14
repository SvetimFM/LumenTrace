CREATE TABLE `exposures` (
	`id` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`author` text NOT NULL,
	`time` integer NOT NULL,
	`settings` text NOT NULL,
	`frame` blob,
	`thumb` blob
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_daily` ON `exposures` (`day`,`author`);--> statement-breakpoint
CREATE INDEX `day_order` ON `exposures` (`day`,`time`);