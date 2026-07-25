export type EntityMapProperties = {
  slug: string;
  name: string;
  acronym: string | null;
  type: string;
  country: string;
  continent: string | null;
  sectors: string[];
  shortBio: string | null;
  logoUrl: string | null;
  asaCertified: boolean;
  verified?: boolean;
};

export type EntityGeoJSONFeature = {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: EntityMapProperties;
};

export type EntityGeoJSONCollection = {
  type: "FeatureCollection";
  features: EntityGeoJSONFeature[];
};

export type EventMapProperties = {
  id: string;
  title: string;
  type: string;
  startDate: string;
  endDate: string | null;
  location: string | null;
  entityId: string | null;
  phase: string;
};

export type EventGeoJSONFeature = {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: EventMapProperties;
};

export type EventGeoJSONCollection = {
  type: "FeatureCollection";
  features: EventGeoJSONFeature[];
};

/** @deprecated use EntityGeoJSONFeature */
export type GeoJSONFeature = EntityGeoJSONFeature;
/** @deprecated use EntityGeoJSONCollection */
export type GeoJSONFeatureCollection = EntityGeoJSONCollection;

export type EntityPopupState = {
  kind: "entity";
  lng: number;
  lat: number;
  slug: string;
  name: string;
  acronym: string | null;
  type: string;
  country: string;
  sectors: string[];
  shortBio: string | null;
  asaCertified: boolean;
};

export type EventPopupState = {
  kind: "event";
  lng: number;
  lat: number;
  id: string;
  title: string;
  type: string;
  phase: string;
  location: string | null;
  startDate: string;
};

export type MapPopupState = EntityPopupState | EventPopupState;

export type HoverTooltip = {
  lng: number;
  lat: number;
  label: string;
};
