export interface Resource {
  id: number;
  name: string;
  description: string;
  availableFrom: string;
  availableUntil: string;
  ownerId: string;
}

// A period when a resource is already booked.
export interface TimeWindow {
  start: string;
  end: string;
}
