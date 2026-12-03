-- AlterTable
ALTER TABLE `concurso` ADD COLUMN `motivoCancelamento` TEXT NULL,
    MODIFY `tema` VARCHAR(191) NULL DEFAULT 'Livre';
