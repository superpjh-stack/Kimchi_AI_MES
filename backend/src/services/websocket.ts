import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { logger } from '../config/logger';
import { JwtPayload } from '../middlewares/auth';

type Room = 'production' | 'equipment' | 'anomaly' | 'inventory' | 'dashboard';

let io: SocketIOServer;

export function setupSocketio(server: HttpServer): SocketIOServer {
  io = new SocketIOServer(server, {
    cors: {
      origin: config.CORS_ORIGIN,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // JWT authentication middleware
  io.use((socket: Socket, next) => {
    const token = socket.handshake.query.token as string | undefined;

    if (!token) {
      return next(new Error('Authentication error: token required'));
    }

    try {
      const decoded = jwt.verify(token, config.JWT_SECRET) as JwtPayload;
      (socket as Socket & { user: JwtPayload }).user = decoded;
      next();
    } catch {
      next(new Error('Authentication error: invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as Socket & { user?: JwtPayload }).user;
    logger.info('WebSocket client connected', { userId: user?.id, socketId: socket.id });

    // Allow client to join specific rooms
    socket.on('join', (room: Room) => {
      const validRooms: Room[] = ['production', 'equipment', 'anomaly', 'inventory', 'dashboard'];
      if (validRooms.includes(room)) {
        socket.join(room);
        logger.debug('Client joined room', { socketId: socket.id, room });
      }
    });

    socket.on('leave', (room: Room) => {
      socket.leave(room);
    });

    socket.on('disconnect', (reason) => {
      logger.info('WebSocket client disconnected', { userId: user?.id, reason });
    });

    // Join dashboard room by default
    socket.join('dashboard');
  });

  logger.info('Socket.io server initialized');
  return io;
}

export function emitToRoom(room: Room, event: string, data: unknown): void {
  if (!io) {
    logger.warn('Socket.io not initialized, cannot emit event', { room, event });
    return;
  }
  io.to(room).emit(event, data);
  logger.debug('Emitted event to room', { room, event });
}

// Typed event emitters
export const wsEvents = {
  productionUpdate: (data: unknown) => emitToRoom('production', 'production:update', data),
  equipmentSensor: (data: unknown) => emitToRoom('equipment', 'equipment:sensor', data),
  anomalyDetected: (data: unknown) => emitToRoom('anomaly', 'anomaly:detected', data),
  inventoryLow: (data: unknown) => emitToRoom('inventory', 'inventory:low', data),
  dashboardKpi: (data: unknown) => emitToRoom('dashboard', 'dashboard:kpi', data),
};
