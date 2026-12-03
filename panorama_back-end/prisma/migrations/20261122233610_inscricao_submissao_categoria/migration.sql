/*
  Warnings:

  - A unique constraint covering the columns `[inscricaoId,categoriaId]` on the table `Submissao` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `categoriaId` to the `Submissao` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `obra` MODIFY `texto` TEXT NULL;

-- AlterTable
ALTER TABLE `submissao` ADD COLUMN `categoriaId` BIGINT NOT NULL,
    MODIFY `notaFinal` DECIMAL(5, 2) NULL;

-- CreateIndex
CREATE INDEX `Submissao_categoriaId_fkey` ON `Submissao`(`categoriaId`);

-- CreateIndex
CREATE UNIQUE INDEX `Submissao_inscricaoId_categoriaId_key` ON `Submissao`(`inscricaoId`, `categoriaId`);

-- AddForeignKey
ALTER TABLE `Submissao` ADD CONSTRAINT `Submissao_categoriaId_fkey` FOREIGN KEY (`categoriaId`) REFERENCES `Categoria`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
