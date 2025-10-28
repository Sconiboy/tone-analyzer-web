CREATE TABLE `analyses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`messageText` text NOT NULL,
	`messageType` enum('sms','email') NOT NULL,
	`relationship` enum('friend','coworker','other') NOT NULL,
	`additionalContext` text,
	`toneResult` text NOT NULL,
	`sentiment` enum('positive','neutral','negative','confrontational') NOT NULL,
	`colorCode` varchar(20) NOT NULL,
	`suggestedResponses` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `analyses_id` PRIMARY KEY(`id`)
);
