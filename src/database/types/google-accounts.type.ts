export interface GoogleAccountRow {
  id: number;
  googleAccountId: string;
  googleSubjectHash: string;
  createdAt: Date;
  updatedAt: Date;
}

// Create DTO
export type CreateGoogleAccount = Omit<GoogleAccountRow, "id" | "createdAt" | "updatedAt">;

// Update DTO
export type UpdateGoogleAccount = Partial<CreateGoogleAccount>;

// Public DTO
export type PublicGoogleAccount = Omit<GoogleAccountRow, "googleSubjectHash">;