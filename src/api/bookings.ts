import type { TimeWindow } from '@/types/resources';
import type { Booking } from '@/types/booking';
import { authFetch } from '@/api/auth-fetch';


// The part of a booking-service answer this file needs.
interface BookedWindowResponse {
  start: string;
  end: string;
}

interface NewBooking {
  resource_id: number;
  start: string;
  end: string;
}

interface BookingResponse {
  id: number;
  resource_id: number;
  start: string;
  end: string;
  status: string;
  user_id: string;
}

const toBooking = (data: BookingResponse): Booking => ({
  id: data.id,
  resourceId: data.resource_id,
  start: data.start,
  end: data.end,
  status: data.status,
  userId: data.user_id,
});

const toTimeWindow = (data: BookedWindowResponse): TimeWindow => ({
  start: data.start,
  end: data.end,
});

// The times a resource is already booked, from booking-service.
// Only start and end are kept: who booked it is not shown to other users.
export const getBookedWindows = async (
  resourceId: number,
): Promise<TimeWindow[]> => {
  const query = new URLSearchParams({ resource_id: String(resourceId) });
  const response = await fetch(`/bookings?${query}`);
  if (!response.ok) {
    throw new Error(`Could not load bookings (HTTP ${response.status})`);
  }
  const data = (await response.json()) as BookedWindowResponse[];
  return data.map((booking) => ({ start: booking.start, end: booking.end }));
};

export const createBooking = async (input: NewBooking): Promise<TimeWindow> => {
  const response = await authFetch('/bookings/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (response.status === 409) {
    throw new Error('That time is already booked');
  }
  if (!response.ok) {
    throw new Error(`Could not create booking (HTTP ${response.status})`);
  }
  return toTimeWindow((await response.json()) as BookedWindowResponse);
};

export const getMyBookings = async (): Promise<Booking[]> => {
  const response = await authFetch('/bookings/mine');
  if (!response.ok) {
    throw new Error(`Could not load your bookings (HTTP ${response.status})`);
  }
  const data = (await response.json()) as BookingResponse[];
  return data.map((booking) => toBooking(booking));
};

export const getAllBookings = async (): Promise<Booking[]> => {
  const response = await authFetch('/bookings/all');
  if (response.status === 403) {
    throw new Error('Admins only');
  }
  if (!response.ok) {
    throw new Error(`Could not load bookings (HTTP ${response.status})`);
  }
  const data = (await response.json()) as BookingResponse[];
  return data.map((booking) => toBooking(booking));
};

export const deleteBooking = async (id: number): Promise<void> => {
  const response = await authFetch(`/bookings/${id}`, { method: 'DELETE' });
  if (!response.ok) {
    throw new Error(`Could not delete booking (HTTP ${response.status})`);
  }
};