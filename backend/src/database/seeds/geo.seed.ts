import { EntityManager } from 'typeorm';
import { Amenity } from '../../modules/catalog/entities/amenity.entity';
import { Category } from '../../modules/catalog/entities/category.entity';
import { DestinationPhoto } from '../../modules/geo/entities/destination-photo.entity';
import { Destination } from '../../modules/geo/entities/destination.entity';
import { PointOfInterest } from '../../modules/geo/entities/point-of-interest.entity';
import { Region } from '../../modules/geo/entities/region.entity';
import {
  accommodationCategorySlugs,
  categoriesData,
  destinationCategorySlugs,
  destinationsData,
  readingsData,
  regionsData,
  seasonsData,
  staysData,
} from './seed-data';
import { slugify, upsertBy } from './seed-helpers';

const amenityIcons: Record<string, string> = {
  'cafe-da-manha': 'coffee',
  'wi-fi': 'wifi',
  estacionamento: 'parking',
  acessivel: 'accessible',
  jardim: 'flower',
  'aceita-pets': 'paw',
  trilha: 'trail',
  lareira: 'fireplace',
  cozinha: 'kitchen',
  'vista-do-campo': 'field',
  piscina: 'pool',
  'praia-de-agua-doce': 'beach',
  recreacao: 'games',
  caiaque: 'kayak',
  quintal: 'yard',
  'vista-da-baia': 'bay',
};

const pointsOfInterest: Record<string, { name: string; kind: string; description: string }[]> = {
  'foz-do-iguacu': [
    { name: 'Parque Nacional do Iguaçu', kind: 'parque', description: 'Criado em 1939 e Patrimônio Mundial da Unesco desde 1986.' },
    { name: 'Garganta do Diabo', kind: 'mirante', description: 'A passarela no fim da trilha, diante da queda principal.' },
  ],
  curitiba: [
    { name: 'Jardim Botânico', kind: 'parque', description: 'A estufa de vidro e os canteiros que viraram cartão-postal da capital.' },
    { name: 'Santa Felicidade', kind: 'gastronomia', description: 'Bairro gastronômico de cantinas e vinícolas.' },
  ],
  londrina: [
    { name: 'Lago Igapó', kind: 'parque', description: 'O lago que corta a cidade, com margens para caminhar.' },
    { name: 'Museu Histórico', kind: 'museu', description: 'Ocupa a antiga estação de trem da cidade.' },
  ],
  morretes: [
    { name: 'Viaduto do Carvalho', kind: 'ferrovia', description: 'Trecho da ferrovia colado na encosta da Serra do Mar.' },
    { name: 'Ponte São João', kind: 'ferrovia', description: 'Ponte ferroviária que cruza um vale fundo na serra.' },
  ],
  'vila-velha': [
    { name: 'Parque Estadual de Vila Velha', kind: 'parque', description: 'Arenitos esculpidos pelo vento e pela chuva.' },
  ],
  tibagi: [{ name: 'Cânion Guartelá', kind: 'natureza', description: 'O rio Iapó corre no fundo do cânion, protegido por parque estadual.' }],
  'ilha-do-mel': [{ name: 'Farol das Conchas', kind: 'mirante', description: 'Farol branco no alto do morro, acima da praia.' }],
  lapa: [{ name: 'Theatro São João', kind: 'cultura', description: 'Teatro do centro histórico tombado da Lapa.' }],
  fenix: [
    { name: 'Ruínas de Vila Rica do Espírito Santo', kind: 'história', description: 'Cidade espanhola abandonada em 1632, hoje parque estadual.' },
  ],
  colombo: [{ name: 'Gruta do Bacaetava', kind: 'natureza', description: 'Gruta no Circuito Italiano de Turismo Rural.' }],
  tomazina: [{ name: 'Salto Cavalcanti', kind: 'cachoeira', description: 'Queda do rio das Cinzas, terra de canoagem.' }],
  altonia: [{ name: 'Lagoa Xambrê', kind: 'natureza', description: 'Lagoa junto às ilhas do Parque Nacional de Ilha Grande.' }],
  maringa: [{ name: 'Catedral de Maringá', kind: 'cultura', description: 'Catedral em forma de cone, com 124 metros.' }],
};

export interface GeoSeedResult {
  destinationsBySlug: Map<string, Destination>;
  categoriesByKey: Map<string, Category>;
  amenitiesBySlug: Map<string, Amenity>;
}

async function seedCategories(manager: EntityManager): Promise<Map<string, Category>> {
  const result = new Map<string, Category>();
  for (const scope of ['destination', 'experience'] as const) {
    for (const item of categoriesData.destination) {
      const slug = destinationCategorySlugs[item.id];
      const category = await upsertBy(manager, Category, { scope, slug }, { name: item.label, icon: item.icon });
      result.set(`${scope}:${slug}`, category);
    }
  }
  for (const item of categoriesData.accommodation) {
    const slug = accommodationCategorySlugs[item.id];
    const category = await upsertBy(manager, Category, { scope: 'accommodation', slug }, { name: item.label, icon: item.icon });
    result.set(`accommodation:${slug}`, category);
  }
  return result;
}

async function seedAmenities(manager: EntityManager): Promise<Map<string, Amenity>> {
  const result = new Map<string, Amenity>();
  const names = [...new Set(staysData.flatMap((stay) => stay.amenities))];
  for (const name of names) {
    const slug = slugify(name);
    result.set(slug, await upsertBy(manager, Amenity, { slug }, { name, icon: amenityIcons[slug] ?? null }));
  }
  return result;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function bestSeasonFor(slug: string): string | null {
  const season = seasonsData.find((item) => item.destinations.includes(slug));
  return season ? `${season.label} (${season.months.toLowerCase()})` : null;
}

export async function seedGeo(manager: EntityManager): Promise<GeoSeedResult> {
  const categoriesByKey = await seedCategories(manager);
  const amenitiesBySlug = await seedAmenities(manager);
  const regionsByCode = new Map<string, (typeof regionsData)[number]>();
  for (const region of regionsData) {
    regionsByCode.set(region.code, region);
    await upsertBy(
      manager,
      Region,
      { code: region.code },
      {
        name: region.name,
        description: region.description,
        outlinePath: region.outlinePath,
        color: region.color,
        sortOrder: region.sortOrder,
      },
    );
  }
  const destinationsBySlug = new Map<string, Destination>();
  const featuredBySlug = new Map(destinationsData.map((destination) => [destination.slug, destination]));
  for (const region of regionsData) {
    for (const municipality of region.municipalities) {
      const slug = slugify(municipality.name);
      if (featuredBySlug.has(slug)) continue;
      const destination = await upsertBy(
        manager,
        Destination,
        { slug },
        {
          name: municipality.name,
          municipality: municipality.name,
          state: 'PR',
          regionCode: region.code,
          mapX: municipality.mapX,
          mapY: municipality.mapY,
          isFeatured: false,
          status: 'draft',
        },
      );
      destinationsBySlug.set(slug, destination);
    }
  }
  for (const featured of destinationsData) {
    const region = regionsByCode.get(featured.region);
    if (!region) throw new Error(`Unknown region ${featured.region}`);
    const municipality = region.municipalities.find((item) => item.name === featured.city);
    const coordinates = featured.spot ?? (municipality ? [municipality.mapX, municipality.mapY] : null);
    const reading = readingsData.find((item) => item.destination === featured.slug);
    const tip = reading?.paragraphs.find((paragraph) => paragraph.startsWith('Dica:'));
    const story = reading?.paragraphs.filter((paragraph) => !paragraph.startsWith('Dica:')).join('\n\n');
    const category = categoriesByKey.get(`destination:${destinationCategorySlugs[featured.categories[0]]}`);
    const destination = await upsertBy(
      manager,
      Destination,
      { slug: featured.slug },
      {
        name: featured.name,
        municipality: featured.city,
        state: 'PR',
        regionCode: featured.region,
        categoryId: category?.id ?? null,
        summary: featured.summary,
        description: story ? `${featured.summary}\n\n${story}` : `${featured.summary}\n\n${region.description}`,
        travelTips: tip ? capitalize(tip.replace(/^Dica:\s*/, '')) : null,
        bestSeason: bestSeasonFor(featured.slug),
        coverImage: featured.coverImage,
        isFeatured: true,
        mapX: coordinates?.[0] ?? null,
        mapY: coordinates?.[1] ?? null,
        status: 'published',
      },
    );
    destinationsBySlug.set(featured.slug, destination);
    await upsertBy(
      manager,
      DestinationPhoto,
      { destinationId: destination.id, url: featured.coverImage },
      { alt: featured.alt, sortOrder: 0 },
    );
    for (const point of pointsOfInterest[featured.slug] ?? []) {
      await upsertBy(
        manager,
        PointOfInterest,
        { destinationId: destination.id, name: point.name },
        { kind: point.kind, description: point.description },
      );
    }
  }
  return { destinationsBySlug, categoriesByKey, amenitiesBySlug };
}
