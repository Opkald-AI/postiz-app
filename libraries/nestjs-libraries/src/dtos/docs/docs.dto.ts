import {
  IsBoolean,
  IsDefined,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class DocsDto {
  @IsString()
  @IsDefined()
  @MinLength(1)
  @MaxLength(200)
  title: string;

  @IsString()
  @IsDefined()
  @MaxLength(200000)
  content: string;

  @IsBoolean()
  @IsOptional()
  master?: boolean;
}
