import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { DocsDto } from '@gitroom/nestjs-libraries/dtos/docs/docs.dto';

@Injectable()
export class DocsRepository {
  constructor(private _docs: PrismaRepository<'docs'>) {}

  getDocsByOrgId(orgId: string) {
    return this._docs.model.docs.findMany({
      where: { organizationId: orgId, deletedAt: null },
      select: { id: true, title: true, master: true, updatedAt: true },
      orderBy: [{ master: 'desc' }, { title: 'asc' }],
    });
  }

  getDoc(orgId: string, id: string) {
    return this._docs.model.docs.findFirst({
      where: { id, organizationId: orgId, deletedAt: null },
      select: {
        id: true,
        title: true,
        content: true,
        master: true,
        updatedAt: true,
      },
    });
  }

  async createDoc(orgId: string, body: DocsDto) {
    const { id } = await this._docs.model.docs.create({
      data: {
        organizationId: orgId,
        title: body.title,
        content: body.content,
        master: !!body.master,
      },
      select: { id: true },
    });

    if (body.master) {
      await this.unsetOtherMasters(orgId, id);
    }

    return { id };
  }

  async updateDoc(orgId: string, id: string, body: DocsDto) {
    const { count } = await this._docs.model.docs.updateMany({
      where: { id, organizationId: orgId, deletedAt: null },
      data: {
        title: body.title,
        content: body.content,
        ...(body.master === undefined ? {} : { master: body.master }),
      },
    });

    if (count && body.master) {
      await this.unsetOtherMasters(orgId, id);
    }

    return { id, updated: count > 0 };
  }

  deleteDoc(orgId: string, id: string) {
    return this._docs.model.docs.updateMany({
      where: { id, organizationId: orgId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
  }

  private unsetOtherMasters(orgId: string, id: string) {
    return this._docs.model.docs.updateMany({
      where: { organizationId: orgId, id: { not: id }, master: true },
      data: { master: false },
    });
  }
}
