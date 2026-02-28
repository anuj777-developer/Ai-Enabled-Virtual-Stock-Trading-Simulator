import { Server, Socket } from 'socket.io';

let socketIO: Server | null = null;

export const initializeSocket = (io: Server): void => {
  socketIO = io;

  io.on('connection', (socket: Socket) => {
    socket.on('join_user_room', (userId: string) => {
      socket.join(`user:${userId}`);
    });

    socket.on('disconnect', () => undefined);

    socket.on('subscribe_quotes', (symbols: string[]) => {
      if (!Array.isArray(symbols)) return;
      symbols
        .map((s) => String(s || '').toUpperCase())
        .filter(Boolean)
        .forEach((symbol) => socket.join(`quote:${symbol}`));
    });

    socket.on('unsubscribe_quotes', (symbols: string[]) => {
      if (!Array.isArray(symbols)) return;
      symbols
        .map((s) => String(s || '').toUpperCase())
        .filter(Boolean)
        .forEach((symbol) => socket.leave(`quote:${symbol}`));
    });
  });
};

export const getSocket = (): Server | null => socketIO;
