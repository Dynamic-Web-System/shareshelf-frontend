<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { getAllBookings, deleteBooking } from '@/api/bookings';
import { getResources } from '@/api/resources';
import type { Booking } from '@/types/booking';

const bookings = ref<Booking[]>([]);
// Resource names by id, so each booking can show what was booked
const resourceNames = ref(new Map<number, string>());
const loading = ref(true);
const error = ref('');


const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

const resourceName = (id: number) =>
  resourceNames.value.get(id) ?? `Resource #${id}`;


const confirmingId = ref(0);
const cancellingId = ref(0);
const cancelError = ref('');

const onCancel = async (booking: Booking) => {
  if (confirmingId.value !== booking.id) {
    confirmingId.value = booking.id;
    cancelError.value = '';
    return;
  }
  cancellingId.value = booking.id;
  try {
    await deleteBooking(booking.id);
    booking.status = 'cancelled';
  } catch (error_) {
    cancelError.value =
      error_ instanceof Error ? error_.message : 'Something went wrong';
  } finally {
    confirmingId.value = 0;
    cancellingId.value = 0;
  }
};

onMounted(async () => {
  try {
    const [loadedBookings, resources] = await Promise.all([
      getAllBookings(),
      getResources(),
    ]);
    bookings.value = loadedBookings;
    resourceNames.value = new Map(
      resources.map((resource) => [resource.id, resource.name]),
    );
  } catch (error_) {
    error.value =
      error_ instanceof Error ? error_.message : 'Something went wrong';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="page">
    <div class="container">
      <div class="header">
        <RouterLink :to="{ name: 'ResourceHome' }" class="back">
          ← Resources
        </RouterLink>
        <h1>All bookings</h1>
      </div>

      <p v-if="loading" class="message">Loading…</p>
      <p v-else-if="error" class="message error">{{ error }}</p>
      <p v-else-if="bookings.length === 0" class="message">
        There are no bookings yet.
      </p>

      <p v-if="cancelError" class="cancel-error">{{ cancelError }}</p>

      <template v-if="!loading && !error && bookings.length > 0">
        <div
          v-for="booking in bookings"
          :key="booking.id"
          class="window"
          :class="{ cancelled: booking.status !== 'active' }"
        >
          <div class="titlebar">
            <span>{{ resourceName(booking.resourceId) }}</span>
            <span class="muted">
              {{ booking.status === 'active' ? `#${booking.id}` : 'Cancelled' }}
            </span>
          </div>
          <div class="content">
            <div>
              <strong>From:</strong>
              {{ formatDateTime(booking.start) }}
            </div>
            <div>
              <strong>Until:</strong>
              {{ formatDateTime(booking.end) }}
            </div>
            <div>
              <strong>Booked by:</strong>
              {{ booking.userId.slice(0, 8) }}
            </div>
            <div v-if="booking.status === 'active'" class="cancel-row">
              <button
                :disabled="cancellingId === booking.id"
                class="btn btn-outline-danger btn-sm"
                type="button"
                @click="onCancel(booking)"
              >
                {{
                  confirmingId === booking.id
                    ? 'Sure? Click again'
                    : 'Cancel booking'
                }}
              </button>
              <button
                v-if="confirmingId === booking.id"
                class="btn btn-outline-secondary btn-sm"
                type="button"
                @click="confirmingId = 0"
              >
                Keep it
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

.cancel-row {
  display: flex;
  gap: 6px;
  margin-top: 4px;
}

.cancel-error {
  margin: 0;
  font-size: 12px;
  color: #c0392b;
  flex-shrink: 0;
}
.page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #e9ecef;
  font-family: system-ui, sans-serif;
}

/* The tall centered column */
.container {
  width: 400px;
  max-width: 90vw;
  height: 85vh;
  background: #ffffff;
  border: 2px solid #343a40;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
}

.header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.header h1 {
  margin: 0;
  font-size: 16px;
}

.back {
  font-size: 12px;
  color: #495057;
  text-decoration: none;
}

.back:hover {
  text-decoration: underline;
}

/* One booking window per line (not clickable) */
.window {
  width: 100%;
  flex-shrink: 0;
  background: #f8f9fa;
  border: 1px solid #6c757d;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
}

.window.cancelled {
  opacity: 0.55;
}

.titlebar {
  background: #343a40;
  color: #fff;
  font-size: 12px;
  padding: 3px 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 3px 3px 0 0;
}

.muted {
  opacity: 0.85;
}

.content {
  padding: 6px;
  font-size: 12px;
  color: #333;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.message {
  margin: auto;
  font-size: 14px;
  color: #6c757d;
}

.message.error {
  color: #c0392b;
}
</style>