import { IsDefined, IsEnum } from 'class-validator';
import { PostStage } from '@prisma/client';

export class ChangePostStageDto {
  @IsDefined()
  @IsEnum(PostStage)
  stage: PostStage;
}
