export type DatabaseConnectionStatus = "connected" | "disconnected" | "unknown" | string;

export interface HealthResponse {
  status: string;
  service: string;
  database: DatabaseConnectionStatus;
  timestamp: string;
  dbError?: string;
}
