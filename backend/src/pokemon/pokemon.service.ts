import { Injectable, BadGatewayException, Logger } from '@nestjs/common';

export interface PokemonSprite {
  id: number;
  url: string;
  name: string;
}

@Injectable()
export class PokemonService {
  private readonly logger = new Logger(PokemonService.name);
  private sprites: PokemonSprite[] = [];

  async getRandomSprite(): Promise<PokemonSprite> {
    try {
      const pokemonId = Math.floor(Math.random() * 898) + 1;
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemonId}`);
      
      if (!response.ok) {
        throw new Error(`PokeAPI error: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      const sprite: PokemonSprite = {
        id: Date.now(),
        url: data.sprites.front_default,
        name: data.name,
      };

      this.sprites.push(sprite);
      return sprite;
    } catch (error) {
      this.logger.error('Failed to fetch from PokeAPI', error);
      throw new BadGatewayException('Unable to fetch Pokemon at this time. Please try again later.');
    }
  }

  findAll() {
    return this.sprites;
  }

  remove(id: number) {
    this.sprites = this.sprites.filter(s => s.id !== id);
    return { deleted: true, id };
  }

  removeAll() {
    this.sprites = [];
    return { deleted: true, count: 0 };
  }
}
