export interface WebApp {
  id: string;
  accountId: string;
  catalogId: string;
  name: string;
  url: string;
  color: string;
  isolated: boolean;
  muted: boolean;
  notificationsEnabled: boolean;
  enabled: boolean;
  position: number;
  partition: string;
  createdAt: string;
  updatedAt: string;
}

export interface WebAppInput {
  catalogId?: string;
  name?: string;
  url?: string;
  color?: string;
  isolated: boolean;
}

export type WebAppPatch = Partial<Pick<WebApp, 'name' | 'url' | 'color' | 'muted' | 'notificationsEnabled' | 'enabled'>>;

export interface CatalogApp {
  id: string;
  name: string;
  url: string;
  color: string;
  category: string;
  description: string;
}
