/**
 * PokeAPI Integration Service
 * Base URL: https://pokeapi.co/api/v2
 * Suporte completo a GIFs animados de 5ª Geração (Black & White DS), Showdown, Sprites de Frente/Costas e Ícones de Tipos
 */

export interface PokeApiPokemon {
  id: number;
  name: string;
  displayName: string;
  types: string[];
  spriteUrl: string;
  pixelSpriteUrl: string;
  pixelBackSpriteUrl: string;
  animatedFrontGif: string;
  animatedBackGif: string;
  moves: string[];
  baseStats: {
    hp: number;
    attack: number;
    defense: number;
    specialAttack: number;
    specialDefense: number;
    speed: number;
  };
}

export interface PokemonSearchResult {
  id: number;
  name: string;
}

export const TYPE_NAME_TO_ID: Record<string, number> = {
  normal: 1,
  fighting: 2,
  flying: 3,
  poison: 4,
  ground: 5,
  rock: 6,
  bug: 7,
  ghost: 8,
  steel: 9,
  fire: 10,
  water: 11,
  grass: 12,
  electric: 13,
  psychic: 14,
  ice: 15,
  dragon: 16,
  dark: 17,
  fairy: 18,
};

export const SPECIES_TO_ID_MAP: Record<string, number> = {
  // Gen 1
  bulbasaur: 1,
  ivysaur: 2,
  venusaur: 3,
  charmander: 4,
  charmeleon: 5,
  charizard: 6,
  squirtle: 7,
  wartortle: 8,
  blastoise: 9,
  "nidoran-f": 29,
  nidorina: 30,
  nidoqueen: 31,
  "nidoran-m": 32,
  nidorino: 33,
  nidoking: 34,
  pikachu: 25,
  raichu: 26,
  clefable: 36,
  ninetales: 38,
  growlithe: 58,
  arcanine: 59,
  alakazam: 65,
  machamp: 68,
  slowbro: 80,
  gengar: 94,
  haunter: 93,
  gastly: 92,
  electabuzz: 125,
  magmar: 126,
  gyarados: 130,
  magikarp: 129,
  lapras: 131,
  eevee: 133,
  vaporeon: 134,
  jolteon: 135,
  flareon: 136,
  snorlax: 143,
  dratini: 147,
  dragonair: 148,
  dragonite: 149,
  mewtwo: 150,
  // Gen 2
  typhlosion: 157,
  feraligatr: 160,
  ampharos: 181,
  scizor: 212,
  heracross: 214,
  skarmory: 227,
  kingdra: 230,
  larvitar: 246,
  pupitar: 247,
  tyranitar: 248,
  blissey: 242,
  // Gen 3
  sceptile: 254,
  blaziken: 257,
  swampert: 260,
  gardevoir: 282,
  breloom: 286,
  shroomish: 285,
  slaking: 289,
  mawile: 303,
  aggron: 306,
  flygon: 330,
  altaria: 334,
  milotic: 350,
  feebas: 349,
  salamence: 373,
  metagross: 376,
  // Gen 4
  torterra: 389,
  infernape: 392,
  empoleon: 395,
  staraptor: 398,
  luxray: 405,
  roserade: 407,
  garchomp: 445,
  gabite: 444,
  gible: 443,
  lucario: 448,
  riolu: 447,
  hippowdon: 450,
  drapion: 452,
  toxicroak: 454,
  abomasnow: 460,
  weavile: 461,
  magnezone: 462,
  rhyperior: 464,
  togekiss: 468,
  gliscor: 472,
  mamoswine: 473,
  gallade: 475,
  rotom: 479,
  'rotom-wash': 10008,
  'rotom-heat': 10009,
  'rotom-frost': 10010,
  'rotom-fan': 10011,
  'rotom-mow': 10012,
  // Gen 5
  excadrill: 530,
  drilbur: 529,
  conkeldurr: 534,
  whimsicott: 547,
  krookodile: 553,
  darmanitan: 555,
  scrafty: 560,
  zoroark: 571,
  chandelure: 609,
  haxorus: 612,
  bisharp: 625,
  hydreigon: 635,
  volcarona: 637,
  // Gen 6
  greninja: 658,
  talonflame: 663,
  aegislash: 681,
  sylveon: 700,
  goodra: 706,
  noivern: 715,
  // Gen 7
  decidueye: 724,
  incineroar: 727,
  primarina: 730,
  vikavolt: 738,
  toxapex: 748,
  mimikyu: 778,
  kommo_o: 784,
  // Gen 8
  rillaboom: 812,
  cinderace: 815,
  inteleon: 818,
  corviknight: 823,
  corvisquire: 822,
  rookidee: 821,
  orbeetle: 826,
  grimmsnarl: 861,
  dragapult: 887,
  drakloak: 886,
  dreepy: 885,
  // Gen 9
  meowscarada: 908,
  skeledirge: 911,
  quaquaval: 914,
  ceruledge: 937,
  armarouge: 936,
  baxcalibur: 998,
  kingambit: 983,
  annihilape: 979,
  gholdengo: 1000,
};

export const POKEMON_DEFAULT_TYPES: Record<string, string[]> = {
  charmander: ['fire'],
  charmeleon: ['fire'],
  charizard: ['fire', 'flying'],
  gastly: ['ghost', 'poison'],
  haunter: ['ghost', 'poison'],
  gengar: ['ghost', 'poison'],
  gible: ['dragon', 'ground'],
  gabite: ['dragon', 'ground'],
  garchomp: ['dragon', 'ground'],
  breloom: ['grass', 'fighting'],
  shroomish: ['grass'],
  gyarados: ['water', 'flying'],
  magikarp: ['water'],
  riolu: ['fighting'],
  lucario: ['fighting', 'steel'],
  togepi: ['fairy'],
  togetic: ['fairy', 'flying'],
  togekiss: ['fairy', 'flying'],
  larvitar: ['rock', 'ground'],
  pupitar: ['rock', 'ground'],
  tyranitar: ['rock', 'dark'],
  drilbur: ['ground'],
  excadrill: ['ground', 'steel'],
  'rotom-wash': ['electric', 'water'],
  rotom: ['electric', 'ghost'],
  rookidee: ['flying'],
  corvisquire: ['flying'],
  corviknight: ['flying', 'steel'],
  ralts: ['psychic', 'fairy'],
  kirlia: ['psychic', 'fairy'],
  gardevoir: ['psychic', 'fairy'],
  feebas: ['water'],
  milotic: ['water'],
  growlithe: ['fire'],
  arcanine: ['fire'],
  bulbasaur: ['grass', 'poison'],
  ivysaur: ['grass', 'poison'],
  venusaur: ['grass', 'poison'],
  squirtle: ['water'],
  wartortle: ['water'],
  blastoise: ['water'],
  pikachu: ['electric'],
  eevee: ['normal'],
  snorlax: ['normal'],
  abra: ['psychic'],
  kadabra: ['psychic'],
  alakazam: ['psychic'],
  'nidoran-m': ['poison'],
  nidorino: ['poison'],
  nidoking: ['poison', 'ground'],
  'nidoran-f': ['poison'],
  nidorina: ['poison'],
  nidoqueen: ['poison', 'ground'],
  dragonite: ['dragon', 'flying'],
  mewtwo: ['psychic'],
  scizor: ['bug', 'steel'],
  dragapult: ['dragon', 'ghost'],
  metagross: ['steel', 'psychic'],
};

export class PokeApiService {
  private static readonly BASE_URL = 'https://pokeapi.co/api/v2';
  private static cache = new Map<string, PokeApiPokemon>();
  private static pokemonCatalog: PokemonSearchResult[] | null = null;
  private static pokemonCatalogRequest: Promise<PokemonSearchResult[]> | null = null;

  public static async searchPokemon(query: string, limit = 10): Promise<PokemonSearchResult[]> {
    const cleanQuery = query.trim().toLowerCase().replace(/[\s_]+/g, '-');
    if (cleanQuery.length < 2) return [];

    if (!this.pokemonCatalog) {
      if (!this.pokemonCatalogRequest) {
        this.pokemonCatalogRequest = fetch(`${this.BASE_URL}/pokemon?limit=2000`)
          .then(async (response) => {
            if (!response.ok) {
              throw new Error(`PokeAPI catalog request failed with status ${response.status}`);
            }

            const data: unknown = await response.json();
            if (
              typeof data !== 'object' ||
              data === null ||
              !('results' in data) ||
              !Array.isArray(data.results)
            ) {
              throw new Error('PokeAPI returned an invalid Pokémon catalog');
            }

            return data.results.flatMap((entry): PokemonSearchResult[] => {
              if (
                typeof entry !== 'object' ||
                entry === null ||
                !('name' in entry) ||
                typeof entry.name !== 'string' ||
                !('url' in entry) ||
                typeof entry.url !== 'string'
              ) {
                return [];
              }

              const idMatch = entry.url.match(/\/pokemon\/(\d+)\/?$/);
              return idMatch ? [{ id: Number(idMatch[1]), name: entry.name }] : [];
            });
          })
          .then((catalog) => {
            this.pokemonCatalog = catalog;
            return catalog;
          })
          .catch((error: unknown) => {
            this.pokemonCatalogRequest = null;
            throw error;
          });
      }

      const catalogRequest = this.pokemonCatalogRequest;
      if (!catalogRequest) throw new Error('Pokémon catalog request was not initialized');
      await catalogRequest;
    }

    const catalog = this.pokemonCatalog;
    if (!catalog) throw new Error('PokeAPI returned no Pokémon catalog');
    const normalizedQuery = cleanQuery.replace(/-/g, ' ');
    const matches = catalog.filter((pokemon) =>
      pokemon.name.replace(/-/g, ' ').includes(normalizedQuery)
    );
    return matches.slice(0, Math.max(1, Math.min(limit, 20)));
  }

  public static formatName(name: string): string {
    return name
      .replace(/_/g, '-')
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  private static normalizeSpeciesSlug(speciesOrSlug: string): string | null {
    const slug = speciesOrSlug
      .toLowerCase()
      .trim()
      .split(':')
      .pop()
      ?.replace(/[\s_]+/g, '-');
    return slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? slug : null;
  }

  public static resolvePokemonId(speciesOrSlug: string): number | null {
    const clean = this.normalizeSpeciesSlug(speciesOrSlug);
    if (!clean) return null;

    const cachedPokemon = this.cache.get(clean);
    if (cachedPokemon) {
      return cachedPokemon.id;
    }

    if (SPECIES_TO_ID_MAP[clean]) {
      return SPECIES_TO_ID_MAP[clean];
    }

    const base = clean.split('-')[0];
    if (SPECIES_TO_ID_MAP[base]) {
      return SPECIES_TO_ID_MAP[base];
    }

    return null;
  }

  public static getOfficialSprite(speciesOrId: string | number, shiny: boolean = false): string {
    const id = typeof speciesOrId === 'number'
      ? speciesOrId
      : this.resolvePokemonId(speciesOrId);

    if (id === null) {
      return '/pokemon-placeholder.svg';
    }

    if (shiny) {
      return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${id}.png`;
    }
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
  }

  /**
   * Usa animação pixel art da 5ª geração quando disponível; outras espécies ficam estáticas.
   */
  public static getGen5AnimatedBackGif(speciesOrId: string | number, shiny: boolean = false): string {
    const id = typeof speciesOrId === 'number'
      ? speciesOrId
      : this.resolvePokemonId(speciesOrId);

    if (id === null) {
      const slug = typeof speciesOrId === 'string'
        ? this.normalizeSpeciesSlug(speciesOrId)
        : null;
      if (!slug) return '/pokemon-placeholder.svg';
      const folder = shiny ? 'ani-back-shiny' : 'ani-back';
      return `https://play.pokemonshowdown.com/sprites/${folder}/${slug}.gif`;
    }

    if (id <= 649) {
      const shinyPath = shiny ? 'shiny/' : '';
      return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/back/${shinyPath}${id}.gif`;
    }

    if (typeof speciesOrId === 'string') {
      const slug = this.normalizeSpeciesSlug(speciesOrId);
      if (slug) {
        const folder = shiny ? 'ani-back-shiny' : 'ani-back';
        return `https://play.pokemonshowdown.com/sprites/${folder}/${slug}.gif`;
      }
    }

    return this.getPixelSprite(speciesOrId, { back: true, shiny });
  }

  /**
   * Usa animação pixel art da 5ª geração quando disponível; outras espécies ficam estáticas.
   */
  public static getGen5AnimatedFrontGif(speciesOrId: string | number, shiny: boolean = false): string {
    const id = typeof speciesOrId === 'number'
      ? speciesOrId
      : this.resolvePokemonId(speciesOrId);

    if (id === null) {
      const slug = typeof speciesOrId === 'string'
        ? this.normalizeSpeciesSlug(speciesOrId)
        : null;
      if (!slug) return '/pokemon-placeholder.svg';
      const folder = shiny ? 'ani-shiny' : 'ani';
      return `https://play.pokemonshowdown.com/sprites/${folder}/${slug}.gif`;
    }

    if (id <= 649) {
      const shinyPath = shiny ? 'shiny/' : '';
      return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/${shinyPath}${id}.gif`;
    }

    if (typeof speciesOrId === 'string') {
      const slug = this.normalizeSpeciesSlug(speciesOrId);
      if (slug) {
        const folder = shiny ? 'ani-shiny' : 'ani';
        return `https://play.pokemonshowdown.com/sprites/${folder}/${slug}.gif`;
      }
    }

    return this.getPixelSprite(speciesOrId, { shiny });
  }

  /**
   * Sprite estatico pixel art (Fallback)
   */
  public static getPixelSprite(
    speciesOrId: string | number,
    options?: { back?: boolean; shiny?: boolean; animated?: boolean }
  ): string {
    const id = typeof speciesOrId === 'number'
      ? speciesOrId
      : this.resolvePokemonId(speciesOrId);

    const isBack = options?.back !== undefined ? options.back : false;
    const isShiny = !!options?.shiny;

    if (id === null) {
      if (options?.animated && typeof speciesOrId === 'string') {
        return isBack
          ? this.getGen5AnimatedBackGif(speciesOrId, isShiny)
          : this.getGen5AnimatedFrontGif(speciesOrId, isShiny);
      }

      const slug = typeof speciesOrId === 'string'
        ? this.normalizeSpeciesSlug(speciesOrId)
        : null;
      if (!slug) return '/pokemon-placeholder.svg';
      const folder = isShiny ? 'dex-shiny' : 'dex';
      return `https://play.pokemonshowdown.com/sprites/${folder}/${slug}.png`;
    }

    if (options?.animated) {
      return isBack
        ? this.getGen5AnimatedBackGif(speciesOrId, isShiny)
        : this.getGen5AnimatedFrontGif(speciesOrId, isShiny);
    }

    if (id > 649) {
      const slug = typeof speciesOrId === 'string'
        ? this.normalizeSpeciesSlug(speciesOrId)
        : Object.keys(SPECIES_TO_ID_MAP).find((species) => SPECIES_TO_ID_MAP[species] === id);
      if (!slug) return '/pokemon-placeholder.svg';
      const folder = isShiny ? 'dex-shiny' : 'dex';
      return `https://play.pokemonshowdown.com/sprites/${folder}/${slug}.png`;
    }

    if (isBack && isShiny) {
      return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/shiny/${id}.png`;
    }
    if (isBack) {
      return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/${id}.png`;
    }
    if (isShiny) {
      return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${id}.png`;
    }
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
  }

  public static getTypesForSpecies(species: string): string[] {
    const clean = species.toLowerCase().trim().replace(/[\s_]+/g, '-');
    const cachedPokemon = this.cache.get(clean);
    if (cachedPokemon) {
      return cachedPokemon.types;
    }

    if (POKEMON_DEFAULT_TYPES[clean]) {
      return POKEMON_DEFAULT_TYPES[clean];
    }
    const base = clean.split('-')[0];
    if (POKEMON_DEFAULT_TYPES[base]) {
      return POKEMON_DEFAULT_TYPES[base];
    }
    return [];
  }

  public static async getPokemon(nameOrId: string | number): Promise<PokeApiPokemon | null> {
    const cleanKey = String(nameOrId).toLowerCase().trim().replace(/[\s_]+/g, '-');
    
    if (this.cache.has(cleanKey)) {
      return this.cache.get(cleanKey)!;
    }

    const searchParam = cleanKey === 'rotom-wash' ? 'rotom-wash' : cleanKey;
    const res = await fetch(`${this.BASE_URL}/pokemon/${searchParam}`);
    if (res.status === 404) {
      return null;
    }
    if (!res.ok) {
      throw new Error(`PokeAPI request failed with status ${res.status}`);
    }

    const data = await res.json();
    const pokemon: PokeApiPokemon = {
      id: data.id,
      name: data.name,
      displayName: this.formatName(data.name),
      types: data.types.map((t: any) => t.type.name),
      spriteUrl:
        data.sprites?.other?.['official-artwork']?.front_default ||
        `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${data.id}.png`,
      pixelSpriteUrl: this.getPixelSprite(data.name),
      pixelBackSpriteUrl: this.getPixelSprite(data.name, { back: true }),
      animatedFrontGif: this.getGen5AnimatedFrontGif(data.name),
      animatedBackGif: this.getGen5AnimatedBackGif(data.name),
      moves: data.moves.slice(0, 50).map((m: any) => this.formatName(m.move.name)),
      baseStats: {
        hp: data.stats?.[0]?.base_stat || 70,
        attack: data.stats?.[1]?.base_stat || 70,
        defense: data.stats?.[2]?.base_stat || 70,
        specialAttack: data.stats?.[3]?.base_stat || 70,
        specialDefense: data.stats?.[4]?.base_stat || 70,
        speed: data.stats?.[5]?.base_stat || 70,
      },
    };

    this.cache.set(cleanKey, pokemon);
    this.cache.set(String(data.id), pokemon);
    return pokemon;
  }

  public static getPopularSpecies(): { name: string; id: number }[] {
    return [
      { name: 'tyranitar', id: 248 },
      { name: 'excadrill', id: 530 },
      { name: 'rotom-wash', id: 10008 },
      { name: 'corviknight', id: 823 },
      { name: 'garchomp', id: 445 },
      { name: 'charizard', id: 6 },
      { name: 'gengar', id: 94 },
      { name: 'lucario', id: 448 },
      { name: 'togekiss', id: 468 },
      { name: 'milotic', id: 350 },
      { name: 'arcanine', id: 59 },
      { name: 'breloom', id: 286 },
    ];
  }
}
