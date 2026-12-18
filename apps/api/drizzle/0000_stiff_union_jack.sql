CREATE TABLE `role_accesses` (
	`id` int AUTO_INCREMENT NOT NULL COMMENT 'Unique role access identifier (primary key: 1: Super Admin, 2: Admin, 3: User)',
	`name` varchar(100) NOT NULL COMMENT 'Role name (e.g., Super Admin, Admin, User)',
	`description` varchar(255) COMMENT 'Optional description of the role''s permissions',
	`created_at` timestamp NOT NULL DEFAULT (now()) COMMENT 'Record creation timestamp',
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record last update timestamp',
	CONSTRAINT `role_accesses_id` PRIMARY KEY(`id`),
	CONSTRAINT `role_accesses_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `account` (
	`id` varchar(36) NOT NULL COMMENT 'Unique role access identifier (primary key: 1: Super Admin, 2: Admin, 3: User)',
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` timestamp(3),
	`refresh_token_expires_at` timestamp(3),
	`scope` text,
	`password` text,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()) COMMENT 'Record creation timestamp',
	`updated_at` timestamp(3) NOT NULL COMMENT 'Record last update timestamp',
	CONSTRAINT `account_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `session` (
	`id` varchar(36) NOT NULL COMMENT 'Unique role access identifier (primary key: 1: Super Admin, 2: Admin, 3: User)',
	`expires_at` timestamp(3) NOT NULL,
	`token` varchar(255) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()) COMMENT 'Record creation timestamp',
	`updated_at` timestamp(3) NOT NULL COMMENT 'Record last update timestamp',
	`ip_address` text,
	`user_agent` text,
	`user_id` varchar(36) NOT NULL,
	CONSTRAINT `session_id` PRIMARY KEY(`id`),
	CONSTRAINT `session_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `user` (
	`id` varchar(36) NOT NULL COMMENT 'Unique role access identifier (primary key: 1: Super Admin, 2: Admin, 3: User)',
	`name` varchar(255) NOT NULL COMMENT 'Role name (e.g., Super Admin, Admin, User)',
	`email` varchar(255) NOT NULL,
	`email_verified` boolean NOT NULL DEFAULT false,
	`image` text,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()) COMMENT 'Record creation timestamp',
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()) COMMENT 'Record last update timestamp',
	`role_access` int DEFAULT 3,
	`status` int DEFAULT 1,
	CONSTRAINT `user_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `verification` (
	`id` varchar(36) NOT NULL COMMENT 'Unique role access identifier (primary key: 1: Super Admin, 2: Admin, 3: User)',
	`identifier` varchar(255) NOT NULL,
	`value` text NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()) COMMENT 'Record creation timestamp',
	`updated_at` timestamp(3) NOT NULL DEFAULT (now()) COMMENT 'Record last update timestamp',
	CONSTRAINT `verification_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `account` ADD CONSTRAINT `account_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `session` ADD CONSTRAINT `session_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE INDEX `session_userId_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);