import { applyDecorators, HttpStatus, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { DomainException } from '../../common/errors/domain.exception';
import { isAllowedImageType, MAX_IMAGE_BYTES } from '../users/image-upload';

export function ImageUpload(): MethodDecorator & ClassDecorator {
  return applyDecorators(
    ApiConsumes('multipart/form-data'),
    ApiBody({
      schema: {
        type: 'object',
        properties: {
          file: { type: 'string', format: 'binary' },
          alt: { type: 'string', maxLength: 300 },
        },
        required: ['file'],
      },
    }),
    UseInterceptors(
      FileInterceptor('file', {
        storage: memoryStorage(),
        limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 5 },
        fileFilter: (_request, file, callback) => {
          if (isAllowedImageType(file.mimetype)) {
            callback(null, true);
            return;
          }
          callback(
            new DomainException('UPLOAD_INVALID', 'Envie uma imagem JPEG, PNG ou WebP.', HttpStatus.BAD_REQUEST),
            false,
          );
        },
      }),
    ),
  );
}
