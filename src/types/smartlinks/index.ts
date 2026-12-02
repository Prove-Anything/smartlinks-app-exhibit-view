
// SmartLinks Type Definitions
// Lightweight types for app-specific use cases

export interface Collection {
  id: string;
  name?: string;
  description?: string;
  [key: string]: any;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  [key: string]: any;
}

export interface Proof {
  id: string;
  [key: string]: any;
}

export interface Attestation {
  id: string;
  [key: string]: any;
}

// App configuration types
export type AppConfig = Record<string, string | number | boolean | object>;
export type AppData = any[];
