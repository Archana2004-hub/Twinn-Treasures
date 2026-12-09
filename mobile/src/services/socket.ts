import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../config/api';

let socketInstance: Socket | null = null;

export function connectSocket(token: string): Socket {
  if (socketInstance) {
    socketInstance.disconnect();
  }
  socketInstance = io(API_BASE_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  return socketInstance;
}

export function getSocket(): Socket | null {
  return socketInstance;
}

export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
