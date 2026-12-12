import type { TimeWindow } from '@/types/resources';

// The part of a booking-service answer this file needs.
interface BookedWindowResponse {
  start: string;
  end: string;
}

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
