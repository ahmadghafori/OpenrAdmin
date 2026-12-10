export interface AuthResponse { accessToken: string; refreshToken: string; accessTokenExpiresAtUtc: string; }
export interface UserInfo { id: string; email: string; name: string; roles: string[]; }
export interface Provider { id: string; code: string; name: string; baseUrl?: string | null; isActive: boolean; }
export interface AiModel { id: string; providerId: string; providerCode: string; code: string; displayName: string; contextWindow?: number | null; isActive: boolean; capabilities: string[]; inputPricePerMillion?: number | null; outputPricePerMillion?: number | null; currency?: string | null; }
export interface Plan { id: string; code: string; name: string; monthlyPrice: number; currency: string; isActive: boolean; }
export interface ApiError { message?: string; title?: string; errors?: Record<string, string[]>; }
