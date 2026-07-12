import {
  WebSocketGateway,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
} from '@nestjs/websockets';
import { Socket, Server } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { PokemonService } from './pokemon.service';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3001',
    credentials: true,
  },
})
export class PokemonGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(PokemonGateway.name);

  constructor(
    private readonly pokemonService: PokemonService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const authHeader = client.handshake.headers.authorization;
      const token = authHeader?.split(' ')[1] || client.handshake.auth?.token;

      if (!token) {
        throw new Error('Token missing');
      }

      const secret = this.configService.get<string>('JWT_SECRET');
      const payload = this.jwtService.verify(token, { secret });
      
      client.data.user = payload;
      this.logger.log(`Client connected: ${client.id}`);
    } catch (error) {
      this.logger.error(`Unauthorized connection attempt: ${client.id}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('request-sprite')
  async requestSprite(client: Socket) {
    try {
      const sprite = await this.pokemonService.getRandomSprite();
      client.emit('sprite-served', sprite);
    } catch (error) {
      client.emit('error', { message: 'Could not retrieve sprite at this time.' });
    }
  }

  @SubscribeMessage('delete-sprite')
  handleDeleteSprite(client: Socket, payload: { id: number }) {
    if (payload && payload.id) {
      const result = this.pokemonService.remove(payload.id);
      client.emit('sprite-deleted', result);
    }
  }
}
