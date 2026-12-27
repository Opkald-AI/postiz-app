import { Injectable } from '@nestjs/common';
import { DocsRepository } from '@gitroom/nestjs-libraries/database/prisma/docs/docs.repository';
import { DocsDto } from '@gitroom/nestjs-libraries/dtos/docs/docs.dto';

@Injectable()
export class DocsService {
  constructor(private _docsRepository: DocsRepository) {}

  getDocsByOrgId(orgId: string) {
    return this._docsRepository.getDocsByOrgId(orgId);
  }

  getDoc(orgId: string, id: string) {
    return this._docsRepository.getDoc(orgId, id);
  }

  createDoc(orgId: string, body: DocsDto) {
    return this._docsRepository.createDoc(orgId, body);
  }

  updateDoc(orgId: string, id: string, body: DocsDto) {
    return this._docsRepository.updateDoc(orgId, id, body);
  }

  deleteDoc(orgId: string, id: string) {
    return this._docsRepository.deleteDoc(orgId, id);
  }
}
