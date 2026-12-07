import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, Min } from 'class-validator';
import { MAX_OBRAS_DOWNLOAD } from '../constants/obras.constants';

export class ConteudosObrasDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_OBRAS_DOWNLOAD)
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  submissaoIds!: number[];
}