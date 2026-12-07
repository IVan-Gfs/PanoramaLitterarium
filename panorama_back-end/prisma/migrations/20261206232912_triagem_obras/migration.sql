/*
  Warnings:

  - You are about to drop the column `motivoDesclassificacao` on the `inscricao` table. All the data in the column will be lost.
  - You are about to drop the column `triadoEm` on the `inscricao` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `inscricao` DROP COLUMN `motivoDesclassificacao`,
    DROP COLUMN `triadoEm`;

-- AlterTable
ALTER TABLE `submissao` ADD COLUMN `motivoDesclassificacao` TEXT NULL,
    ADD COLUMN `triadoEm` DATETIME(3) NULL;
