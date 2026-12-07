-- AlterTable
ALTER TABLE `concurso` ADD COLUMN `triagemConcluidaEm` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `inscricao` ADD COLUMN `motivoDesclassificacao` TEXT NULL,
    ADD COLUMN `triadoEm` DATETIME(3) NULL;
