export enum Role {
  USER = 'user',
  MODEL = 'model'
}

export interface Message {
  id: string;
  role: Role;
  text: string;
  timestamp: Date; // Note: When saving to JSON, this becomes string, need to handle hydration
  attachment?: string; // Base64 Data URL for images
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface Bubble {
  id: number;
  x: number;
  y: number;
  size: number;
  speed: number;
}

export interface Decoration {
  id: number;
  type: 'rock' | 'shell' | 'seaweed';
  x: number;
  y: number; // usually relative to bottom
  scale: number;
  color: string;
  rotation?: number;
}