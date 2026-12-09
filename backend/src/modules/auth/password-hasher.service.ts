import { Injectable } from '@nestjs/common';
import { compare, hash } from 'bcrypt';
import { AppConfigService } from '../../config/app-config.service';

@Injectable()
export class PasswordHasher {
  private readonly dummyHash: Promise<string>;

  constructor(private readonly config: AppConfigService) {
    this.dummyHash = hash('viajar-dummy-password', this.config.get('BCRYPT_ROUNDS'));
  }

  hash(password: string): Promise<string> {
    return hash(password, this.config.get('BCRYPT_ROUNDS'));
  }

  verify(password: string, passwordHash: string): Promise<boolean> {
    return compare(password, passwordHash);
  }

  async burn(password: string): Promise<void> {
    await compare(password, await this.dummyHash);
  }
}
