import { DataSource, EntityManager } from 'typeorm';
import { runLockedTransaction } from '../../common/database/write-lock';

export function runSerialTransaction<T>(dataSource: DataSource, work: (manager: EntityManager) => Promise<T>): Promise<T> {
  return runLockedTransaction(dataSource, work);
}
