-- AlterTable
ALTER TABLE `users` ADD COLUMN `passwordResetToken` VARCHAR(255) NULL,
    ADD COLUMN `passwordResetExpires` DATETIME(3) NULL;
