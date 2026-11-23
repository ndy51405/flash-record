export type LocationStatus =
  | 'pending'
  | 'cached'
  | 'precise'
  | 'manual'
  | 'denied'
  | 'unavailable';

export type InputMethod = 'voice' | 'manual';

export interface RecordItem {
  id: string;
  content: string;
  occurredAt: number;
  createdAt: number;
  updatedAt: number;
  isTimeSpecified: boolean;
  inputMethod: InputMethod;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  locationCapturedAt: number | null;
  locationStatus: LocationStatus;
}

export interface CreateRecordInput {
  id?: string;
  content: string;
  occurredAt: number;
  createdAt?: number;
  isTimeSpecified: boolean;
  inputMethod: InputMethod;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  locationCapturedAt?: number | null;
  locationStatus: LocationStatus;
}

export interface UpdateRecordInput {
  content?: string;
  occurredAt?: number;
  isTimeSpecified?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  locationCapturedAt?: number | null;
  locationStatus?: LocationStatus;
}

export interface UpdateLocationInput {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  locationCapturedAt: number | null;
  locationStatus: LocationStatus;
}

export interface ParsedTimeResult {
  content: string;
  occurredAt: Date;
  isTimeSpecified: boolean;
}

export interface RecordSection {
  title: string;
  dateKey: string;
  data: RecordItem[];
}
