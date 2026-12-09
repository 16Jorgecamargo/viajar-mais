import { HttpStatus, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { AppConfigService } from '../../config/app-config.service';
import { DomainException } from '../../common/errors/domain.exception';
import { allowedImageTypes, detectImageType, MAX_IMAGE_BYTES } from '../users/image-upload';

export interface ImageFile {
  buffer: Buffer;
  size: number;
  mimetype: string;
}

export type ImageFolder = 'accommodations' | 'experiences' | 'destinations';

@Injectable()
export class ImageStorageService {
  constructor(private readonly config: AppConfigService) {}

  validate(file: ImageFile | undefined): asserts file is ImageFile {
    if (!file) {
      throw new DomainException('UPLOAD_INVALID', 'Envie uma imagem no campo "file".', HttpStatus.BAD_REQUEST);
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new DomainException('UPLOAD_INVALID', 'A imagem pode ter no máximo 5 MB.', HttpStatus.BAD_REQUEST);
    }
    const detected = detectImageType(file.buffer);
    if (!detected || detected !== file.mimetype) {
      throw new DomainException('UPLOAD_INVALID', 'Envie uma imagem JPEG, PNG ou WebP válida.', HttpStatus.BAD_REQUEST);
    }
  }

  async save(file: ImageFile | undefined, folder: ImageFolder): Promise<string> {
    this.validate(file);
    const detected = detectImageType(file.buffer);
    const extension = allowedImageTypes[detected ?? 'image/jpeg'];
    const directory = join(this.config.uploadsPath, folder);
    await mkdir(directory, { recursive: true });
    const fileName = `${randomUUID()}.${extension}`;
    await writeFile(join(directory, fileName), file.buffer, { flag: 'wx' });
    return `/uploads/${folder}/${fileName}`;
  }

  async remove(url: string | null | undefined): Promise<void> {
    if (!url) return;
    const match = /^\/uploads\/(accommodations|experiences|destinations)\/[^/]+$/.exec(url);
    if (!match) return;
    await unlink(join(this.config.uploadsPath, match[1], basename(url))).catch(() => undefined);
  }
}
