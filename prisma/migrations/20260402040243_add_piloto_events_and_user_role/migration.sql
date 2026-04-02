-- AlterTable
ALTER TABLE `user` ADD COLUMN `role` ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER';

-- CreateTable
CREATE TABLE `piloto_game_events` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `bodyTemplate` TEXT NOT NULL,
    `effectsSummary` VARCHAR(191) NOT NULL,
    `imageSrc` VARCHAR(191) NULL,
    `iconKey` VARCHAR(191) NULL,
    `durationMs` INTEGER NOT NULL,
    `startProbability` DOUBLE NOT NULL,
    `trigger` ENUM('ON_NEW_GAME') NOT NULL,
    `once` BOOLEAN NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `scope` ENUM('GLOBAL', 'NATION', 'BUILDING_TYPE') NOT NULL DEFAULT 'NATION',
    `targetBuildingType` ENUM('base', 'farm', 'mine', 'barracks') NULL,
    `modifiers` JSON NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `piloto_game_events_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
