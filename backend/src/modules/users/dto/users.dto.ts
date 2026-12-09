import {
  avatarResponseSchema,
  interestsResponseSchema,
  updateInterestsSchema,
  updateProfileSchema,
  userProfileSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class UserProfileDto extends createZodDto(userProfileSchema) {}
export class UpdateProfileDto extends createZodDto(updateProfileSchema) {}
export class AvatarResponseDto extends createZodDto(avatarResponseSchema) {}
export class InterestsResponseDto extends createZodDto(interestsResponseSchema) {}
export class UpdateInterestsDto extends createZodDto(updateInterestsSchema) {}
