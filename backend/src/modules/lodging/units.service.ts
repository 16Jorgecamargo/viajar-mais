import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AvailabilityCalendar,
  AvailabilityRangeResult,
  AvailabilityRangeUpdate,
  PartnerUnit,
  PartnerUnitList,
  UnitInput,
  UpdateUnitInput,
} from '@viajar/contracts';
import { EntityManager } from 'typeorm';
import { DomainException, notFound } from '../../common/errors/domain.exception';
import { daysBetween, todayInSaoPaulo } from '../catalog/calendar';
import { ApprovedPartner } from '../catalog/partner-access';
import { AccommodationsRepository } from './accommodations.repository';
import { AccommodationUnit } from './entities/accommodation-unit.entity';
import { toPartnerUnit } from './lodging.mappers';
import { accommodationNotFound } from './partner-accommodations.service';
import { AVAILABILITY_HORIZON_DAYS, buildAvailabilityRows, buildCalendar } from './stay-pricing';

const unitNotFound = () => notFound('Acomodação não encontrada.');

const quantityBelowReserved = () =>
  new DomainException(
    'CONFLICT',
    'Há datas com mais unidades reservadas do que a nova quantidade. Ajuste a quantidade ou cancele as reservas antes.',
    HttpStatus.CONFLICT,
  );

const duplicateName = () =>
  new DomainException('CONFLICT', 'Já existe uma acomodação com este nome neste estabelecimento.', HttpStatus.CONFLICT);

@Injectable()
export class UnitsService {
  constructor(private readonly accommodationsRepository: AccommodationsRepository) {}

  async list(partner: ApprovedPartner, accommodationId: string): Promise<PartnerUnitList> {
    await this.requireAccommodation(partner.id, accommodationId);
    const units = await this.accommodationsRepository.listUnits(accommodationId);
    return { data: units.map(toPartnerUnit) };
  }

  async get(partner: ApprovedPartner, accommodationId: string, unitId: string): Promise<PartnerUnit> {
    return toPartnerUnit(await this.requireUnit(partner.id, accommodationId, unitId));
  }

  async create(partner: ApprovedPartner, accommodationId: string, input: UnitInput): Promise<PartnerUnit> {
    await this.requireAccommodation(partner.id, accommodationId);
    const today = todayInSaoPaulo();
    const unit = await this.accommodationsRepository.transaction(async (manager) => {
      if (await this.accommodationsRepository.unitNameTaken(accommodationId, input.name, undefined, manager)) {
        throw duplicateName();
      }
      const saved = await this.accommodationsRepository.saveUnit(
        {
          accommodationId,
          name: input.name,
          description: input.description ?? null,
          capacity: input.capacity,
          bedSetup: input.bedSetup ?? null,
          basePriceCents: input.basePriceCents,
          quantity: input.quantity,
          active: input.active,
        },
        manager,
      );
      await this.accommodationsRepository.insertAvailability(
        buildAvailabilityRows(saved.id, saved.quantity, today, AVAILABILITY_HORIZON_DAYS),
        manager,
      );
      await this.accommodationsRepository.recomputeMinPrice(accommodationId, manager);
      return saved;
    });
    return toPartnerUnit(unit);
  }

  async update(
    partner: ApprovedPartner,
    accommodationId: string,
    unitId: string,
    input: UpdateUnitInput,
  ): Promise<PartnerUnit> {
    const today = todayInSaoPaulo();
    const unit = await this.accommodationsRepository.transaction(async (manager) => {
      const current = await this.requireUnit(partner.id, accommodationId, unitId, manager);
      if (input.name !== undefined && (await this.accommodationsRepository.unitNameTaken(accommodationId, input.name, unitId, manager))) {
        throw duplicateName();
      }
      if (input.quantity !== undefined && input.quantity !== current.quantity) {
        await this.syncQuantity(current.id, input.quantity, today, manager);
      }
      const fields: Array<keyof UpdateUnitInput> = ['name', 'description', 'capacity', 'bedSetup', 'basePriceCents', 'quantity', 'active'];
      for (const field of fields) {
        if (input[field] !== undefined) Object.assign(current, { [field]: input[field] });
      }
      const saved = await this.accommodationsRepository.saveUnit(current, manager);
      await this.accommodationsRepository.recomputeMinPrice(accommodationId, manager);
      return saved;
    });
    return toPartnerUnit(unit);
  }

  async remove(partner: ApprovedPartner, accommodationId: string, unitId: string): Promise<void> {
    const today = todayInSaoPaulo();
    await this.accommodationsRepository.transaction(async (manager) => {
      const unit = await this.requireUnit(partner.id, accommodationId, unitId, manager);
      if (await this.accommodationsRepository.unitHasFutureReservations(unit.id, today, manager)) {
        throw new DomainException(
          'CONFLICT',
          'Esta acomodação tem reservas futuras. Cancele ou conclua as reservas antes de excluir.',
          HttpStatus.CONFLICT,
        );
      }
      if (await this.accommodationsRepository.unitHasHistory(unit.id, manager)) {
        unit.active = false;
        await this.accommodationsRepository.saveUnit(unit, manager);
      } else {
        await this.accommodationsRepository.deleteUnit(unit.id, manager);
      }
      await this.accommodationsRepository.recomputeMinPrice(accommodationId, manager);
    });
  }

  async calendar(partner: ApprovedPartner, unitId: string, from: string, to: string): Promise<AvailabilityCalendar> {
    const unit = await this.accommodationsRepository.findOwnedUnit(unitId, partner.id);
    if (!unit) throw unitNotFound();
    const rows = await this.accommodationsRepository.findAvailability([unit.id], from, to);
    return { unitId: unit.id, from, to, days: buildCalendar(unit, rows, from, to) };
  }

  async updateAvailability(
    partner: ApprovedPartner,
    unitId: string,
    input: AvailabilityRangeUpdate,
  ): Promise<AvailabilityRangeResult> {
    const today = todayInSaoPaulo();
    if (input.from < today) {
      throw new DomainException(
        'INVALID_DATE_RANGE',
        'Não é possível alterar datas que já passaram.',
        HttpStatus.BAD_REQUEST,
      );
    }
    const updatedDays = await this.accommodationsRepository.transaction(async (manager) => {
      const unit = await this.accommodationsRepository.findOwnedUnit(unitId, partner.id, manager);
      if (!unit) throw unitNotFound();
      await this.accommodationsRepository.insertAvailability(
        buildAvailabilityRows(unit.id, unit.quantity, input.from, daysBetween(input.from, input.to) + 1),
        manager,
      );
      const changes: { priceCents?: number | null; closed?: boolean } = {};
      if (input.priceCents !== undefined) changes.priceCents = input.priceCents;
      if (input.closed !== undefined) changes.closed = input.closed;
      return this.accommodationsRepository.updateAvailabilityRange(unit.id, input.from, input.to, changes, manager);
    });
    return { unitId, from: input.from, to: input.to, updatedDays };
  }

  private async syncQuantity(unitId: string, quantity: number, today: string, manager: EntityManager): Promise<void> {
    await this.accommodationsRepository.insertAvailability(
      buildAvailabilityRows(unitId, quantity, today, AVAILABILITY_HORIZON_DAYS),
      manager,
    );
    const blocked = await this.accommodationsRepository.applyQuantity(unitId, quantity, today, manager);
    if (blocked > 0) throw quantityBelowReserved();
  }

  private async requireAccommodation(partnerId: string, accommodationId: string): Promise<void> {
    const accommodation = await this.accommodationsRepository.findOwned(accommodationId, partnerId);
    if (!accommodation) throw accommodationNotFound();
  }

  private async requireUnit(
    partnerId: string,
    accommodationId: string,
    unitId: string,
    manager?: EntityManager,
  ): Promise<AccommodationUnit> {
    const accommodation = await this.accommodationsRepository.findOwned(accommodationId, partnerId, manager);
    if (!accommodation) throw accommodationNotFound();
    const unit = await this.accommodationsRepository.findOwnedUnit(unitId, partnerId, manager);
    if (!unit || unit.accommodationId !== accommodationId) throw unitNotFound();
    return unit;
  }
}

