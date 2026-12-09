import { Injectable } from '@nestjs/common';
import { AddFavoriteInput, Favorite as FavoriteView, FavoriteIds, FavoriteTarget, Paginated } from '@viajar/contracts';
import { notFound } from '../../common/errors/domain.exception';
import { buildPaginationMeta } from '../../common/pagination/paginate';
import { Favorite } from './entities/favorite.entity';
import { FavoritesRepository } from './favorites.repository';
import { ListingCardsReader, listingKey } from './listing-cards.reader';

const missingMessages: Record<FavoriteTarget, string> = {
  accommodation: 'Hospedagem não encontrada.',
  experience: 'Experiência não encontrada.',
};

function targetOf(favorite: Favorite): { target: FavoriteTarget; id: string } {
  return favorite.accommodationId
    ? { target: 'accommodation', id: favorite.accommodationId }
    : { target: 'experience', id: favorite.experienceId as string };
}

@Injectable()
export class FavoritesService {
  constructor(
    private readonly favoritesRepository: FavoritesRepository,
    private readonly cards: ListingCardsReader,
  ) {}

  async list(userId: string, target: FavoriteTarget | undefined, page: number, pageSize: number): Promise<Paginated<FavoriteView>> {
    const [favorites, total] = await this.favoritesRepository.list(userId, target, page, pageSize);
    const views = await this.toViews(favorites);
    return { data: views, meta: buildPaginationMeta(page, pageSize, total) };
  }

  async ids(userId: string): Promise<FavoriteIds> {
    const favorites = await this.favoritesRepository.listAll(userId);
    return {
      accommodationIds: favorites.flatMap((favorite) => (favorite.accommodationId ? [favorite.accommodationId] : [])),
      experienceIds: favorites.flatMap((favorite) => (favorite.experienceId ? [favorite.experienceId] : [])),
    };
  }

  async add(userId: string, input: AddFavoriteInput): Promise<FavoriteView> {
    const existing = await this.favoritesRepository.findOne(userId, input.target, input.id);
    if (!existing) {
      const exists = await this.favoritesRepository.publishedListingExists(input.target, input.id);
      if (!exists) throw notFound(missingMessages[input.target]);
      await this.favoritesRepository.insert(userId, input.target, input.id);
    }
    const favorite = existing ?? (await this.favoritesRepository.findOne(userId, input.target, input.id));
    if (!favorite) throw notFound(missingMessages[input.target]);
    const [view] = await this.toViews([favorite]);
    return view;
  }

  async remove(userId: string, target: FavoriteTarget, id: string): Promise<void> {
    await this.favoritesRepository.remove(userId, target, id);
  }

  private async toViews(favorites: Favorite[]): Promise<FavoriteView[]> {
    const refs = favorites.map(targetOf);
    const cards = await this.cards.cardsFor(refs);
    return favorites.flatMap((favorite) => {
      const ref = targetOf(favorite);
      const card = cards.get(listingKey(ref.target, ref.id));
      if (!card) return [];
      return [
        {
          id: favorite.id,
          target: ref.target,
          targetId: ref.id,
          createdAt: new Date(favorite.createdAt).toISOString(),
          card,
        },
      ];
    });
  }
}
