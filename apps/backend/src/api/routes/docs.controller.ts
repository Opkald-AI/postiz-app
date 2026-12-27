import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { Organization } from '@prisma/client';
import { ApiTags } from '@nestjs/swagger';
import { DocsService } from '@gitroom/nestjs-libraries/database/prisma/docs/docs.service';
import { DocsDto } from '@gitroom/nestjs-libraries/dtos/docs/docs.dto';

@ApiTags('Docs')
@Controller('/documents')
export class DocsController {
  constructor(private _docsService: DocsService) {}

  @Get('/')
  async getDocs(@GetOrgFromRequest() org: Organization) {
    return this._docsService.getDocsByOrgId(org.id);
  }

  @Get('/:id')
  async getDoc(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string
  ) {
    const doc = await this._docsService.getDoc(org.id, id);
    if (!doc) {
      throw new NotFoundException('Doc not found');
    }
    return doc;
  }

  @Post('/')
  async createDoc(
    @GetOrgFromRequest() org: Organization,
    @Body() body: DocsDto
  ) {
    return this._docsService.createDoc(org.id, body);
  }

  @Put('/:id')
  async updateDoc(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string,
    @Body() body: DocsDto
  ) {
    const result = await this._docsService.updateDoc(org.id, id, body);
    if (!result.updated) {
      throw new NotFoundException('Doc not found');
    }
    return { id };
  }

  @Delete('/:id')
  async deleteDoc(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string
  ) {
    await this._docsService.deleteDoc(org.id, id);
    return { id };
  }
}
