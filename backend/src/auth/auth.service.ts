import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { User } from './entities/user.entity';

import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly jwtService: JwtService,
  ) { }

  async register(registerDto: RegisterDto) {
    try {
      const existingUser = await this.userRepository.findOne({
        where: { username: registerDto.username },
      });

      if (existingUser) {
        throw new BadRequestException('Registration failed. Please verify your data.');
      }

      const hashedPassword = await bcrypt.hash(registerDto.password, 10);
      
      const newUser = this.userRepository.create({
        username: registerDto.username,
        password: hashedPassword,
      });

      await this.userRepository.save(newUser);
      
      return { message: 'User successfully registered' };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('An error occurred during registration.');
    }
  }

  async validateUser(username: string, pass: string): Promise<any> {
    try {
      const user = await this.userRepository.findOne({ where: { username } });
      if (!user) {
        return null;
      }
      
      const isMatch = await bcrypt.compare(pass, user.password);
      if (isMatch) {
        const { password, ...result } = user;
        return result;
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  async login(user: any) {
    try {
      const payload = { username: user.username, sub: user.id };
      return {
        accessToken: this.jwtService.sign(payload),
        user,
      };
    } catch (error) {
      throw new BadRequestException('An error occurred during login.');
    }
  }

  getProfile(user: any) {
    return user;
  }

  async getUserById(id: number): Promise<User | null> {
    const user = await this.userRepository.findOneBy({ id });
    if (user) {
      const { password, ...result } = user;
      return result as User;
    }
    return null;
  }
}
