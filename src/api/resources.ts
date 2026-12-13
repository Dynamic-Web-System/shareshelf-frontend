import { authFetch } from '@/api/auth-fetch';
import type { Resource } from '@/types/resources';

// The shape resource-service sends (Python uses snake_case names).
interface ResourceResponse {
  id: number;
  name: string;
  description: string;
  available_from: string;
  available_until: string;
  owner_id: string;
}

interface NewResource {
  name: string;
  description: string;
  available_from: string;
  available_until: string;
}

// Converts one resource from the service's shape to the frontend's.
const toResource = (data: ResourceResponse): Resource => ({
  id: data.id,
  name: data.name,
  description: data.description,
  availableFrom: data.available_from,
  availableUntil: data.available_until,
  ownerId: data.owner_id,
});

export const getResources = async (): Promise<Resource[]> => {
  const response = await fetch('/resources');
  if (!response.ok) {
    throw new Error(`Could not load resources (HTTP ${response.status})`);
  }
  const data = (await response.json()) as ResourceResponse[];
  return data.map((resource) => toResource(resource));
};

export const getResource = async (id: number): Promise<Resource> => {
  const response = await fetch(`/resources/${id}`);
  if (response.status === 404) {
    throw new Error('Resource not found');
  }
  if (!response.ok) {
    throw new Error(`Could not load resource (HTTP ${response.status})`);
  }
  return toResource((await response.json()) as ResourceResponse);
};

export const createResource = async (input: NewResource): Promise<Resource> => {
  const response = await authFetch('/resources/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error(`Could not create resource (HTTP ${response.status})`);
  }
  return toResource((await response.json()) as ResourceResponse);
};

export const deleteResource = async (id: number): Promise<void> => {
  const response = await authFetch(`/resources/${id}`, { method: 'DELETE' });
  if (!response.ok) {
    throw new Error(`Could not delete resource (HTTP ${response.status})`);
  }
};
