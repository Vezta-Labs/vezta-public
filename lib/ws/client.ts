import { getAccessToken } from "@/lib/api/auth"

type MessageHandler = (data: unknown) => void
type StatusHandler = (status: "connecting" | "connected" | "disconnected" | "reconnecting") => void

export class WsClient {
  // [proprietary]
  connect(): void { /* [proprietary] */ }
  disconnect(): void { /* [proprietary] */ }
  subscribe(_channel: string, _handler: MessageHandler): () => void { /* [proprietary] */ return () => {} }
  onStatus(_handler: StatusHandler): () => void { /* [proprietary] */ return () => {} }
  send(_data: unknown): void { /* [proprietary] */ }
}

export const wsClient = new WsClient()

// Suppress unused import warning
void getAccessToken
