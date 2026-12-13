<script lang="ts" setup>
import { useKeycloak } from '@dsb-norge/vue-keycloak-js';
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { createBooking, getBookedWindows } from '@/api/bookings';
import { getResource, deleteResource } from '@/api/resources';
import type { Resource, TimeWindow } from '@/types/resources';

const keycloak = useKeycloak();
const showForm = ref(false);
const saving = ref(false);
const createError = ref('');
const bookStart = ref('');
const bookEnd = ref('');

// A coloured block in one day column of the calendar.
interface CalendarBlock {
  key: string;
  top: number;
  height: number;
  label: string;
}

// Pixels per hour in the calendar.
const HOUR_HEIGHT = 40;
const MS_PER_HOUR = 3_600_000;
const hours = Array.from({ length: 24 }, (_item, hour) => hour);

const route = useRoute();
const router = useRouter();
const resourceId = Number(route.params.id);

const resource = ref<Resource>();
const booked = ref<TimeWindow[]>([]);
const loading = ref(true);
const error = ref('');
const calBody = useTemplateRef<HTMLElement>('calBody');

// ---------- Formatting ----------
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const formatHM = (ms: number) =>
  new Date(ms).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

const availableDays = computed(() => {
  if (!resource.value) {
    return '';
  }
  const ms =
    new Date(resource.value.availableUntil).getTime() -
    new Date(resource.value.availableFrom).getTime();
  const days = Math.round(ms / (24 * MS_PER_HOUR));
  return `${days} ${days === 1 ? 'day' : 'days'}`;
});

// ---------- Calendar ----------
const startOfWeek = (value: Date | string) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  // Weeks start on Monday
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date;
};

const addDays = (date: Date, count: number) => {
  const result = new Date(date);
  result.setDate(result.getDate() + count);
  return result;
};

const weekStart = ref(startOfWeek(new Date()));

const days = computed(() =>
  Array.from({ length: 7 }, (_item, index) => addDays(weekStart.value, index)),
);

const weekLabel = computed(() => {
  const first = days.value[0]?.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
  });
  const last = days.value[6]?.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${first} – ${last}`;
});

const changeWeek = (weeks: number) => {
  weekStart.value = addDays(weekStart.value, 7 * weeks);
};

const isToday = (day: Date) => day.toDateString() === new Date().toDateString();

// The part of a time window that falls on `day`: one block, or none.
const blockForDay = (
  window: TimeWindow,
  day: Date,
  key: string,
): CalendarBlock[] => {
  const dayStart = day.getTime();
  const dayEnd = addDays(day, 1).getTime();
  const start = Math.max(new Date(window.start).getTime(), dayStart);
  const end = Math.min(new Date(window.end).getTime(), dayEnd);
  if (start >= end) {
    return [];
  }
  return [
    {
      key,
      top: ((start - dayStart) / MS_PER_HOUR) * HOUR_HEIGHT,
      height: Math.max(((end - start) / MS_PER_HOUR) * HOUR_HEIGHT, 16),
      label: `${formatHM(start)}–${formatHM(end)}`,
    },
  ];
};

// The light background: when the resource can be booked on this day.
const availableBlocks = (day: Date) =>
  resource.value
    ? blockForDay(
        {
          start: resource.value.availableFrom,
          end: resource.value.availableUntil,
        },
        day,
        'available',
      )
    : [];

// The dark blocks: when it is already booked on this day.
const bookedBlocks = (day: Date) =>
  booked.value.flatMap((window, index) =>
    blockForDay(window, day, `booked-${index}`),
  );

// Scroll so the first visible booking (or 08:00) is near the top.
const scrollToFirstBooking = async () => {
  await nextTick();
  if (!calBody.value) {
    return;
  }
  const visible = days.value.flatMap((day) => bookedBlocks(day));
  const firstTop = Math.min(...visible.map((block) => block.top));
  const top = Number.isFinite(firstTop) ? firstTop : 8 * HOUR_HEIGHT;
  calBody.value.scrollTop = Math.max(top - HOUR_HEIGHT, 0);
};

const toInputValue = (iso: string) => {
  const date = new Date(iso);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

// Only allow picking times inside the resource's availability.
const minTime = computed(() =>
  resource.value ? toInputValue(resource.value.availableFrom) : '',
);
const maxTime = computed(() =>
  resource.value ? toInputValue(resource.value.availableUntil) : '',
);

const resetForm = () => {
  bookStart.value = '';
  bookEnd.value = '';
  createError.value = '';
};

const toggleForm = () => {
  showForm.value = !showForm.value;
  resetForm();
};

const submitBooking = async () => {
  createError.value = '';
  saving.value = true;
  try {
    // The datetime-local value has no time zone, so toISOString() makes it UTC
    const created = await createBooking({
      resource_id: resourceId,
      start: new Date(bookStart.value).toISOString(),
      end: new Date(bookEnd.value).toISOString(),
    });
    booked.value.push(created);
    resetForm();
    showForm.value = false;
    await scrollToFirstBooking();
  } catch (error_) {
    createError.value =
      error_ instanceof Error ? error_.message : 'Something went wrong';
  } finally {
    saving.value = false;
  }
};

// ---------- Delete ----------
// Only the owner or an admin sees the button (the backend checks it too).
const canDelete = computed(() => {
  if (!keycloak.authenticated || !resource.value) {
    return false;
  }
  const isOwner = keycloak.subject === resource.value.ownerId;
  const isAdmin = keycloak.hasRealmRole?.('admin') === true;
  return isOwner || isAdmin;
});

// First click asks "Sure?", the second one deletes.
const confirmDelete = ref(false);
const deleting = ref(false);
const deleteError = ref('');

const onDelete = async () => {
  if (!confirmDelete.value) {
    confirmDelete.value = true;
    return;
  }
  deleteError.value = '';
  deleting.value = true;
  try {
    await deleteResource(resourceId);
    await router.push({ name: 'ResourceHome' });
  } catch (error_) {
    deleteError.value =
      error_ instanceof Error ? error_.message : 'Something went wrong';
    confirmDelete.value = false;
  } finally {
    deleting.value = false;
  }
};

onMounted(async () => {
  if (!Number.isInteger(resourceId)) {
    error.value = 'Resource not found';
    loading.value = false;
    return;
  }
  try {
    const [loadedResource, loadedBooked] = await Promise.all([
      getResource(resourceId),
      getBookedWindows(resourceId),
    ]);
    resource.value = loadedResource;
    booked.value = loadedBooked;
    // Open on this week if the resource is available now, else on its first week.
    const now = new Date();
    const from = new Date(loadedResource.availableFrom);
    weekStart.value = startOfWeek(now > from ? now : from);
  } catch (error_) {
    error.value =
      error_ instanceof Error ? error_.message : 'Something went wrong';
  } finally {
    loading.value = false;
  }
  await scrollToFirstBooking();
});
</script>

<template>
  <div class="page">
    <div class="container">
      <p v-if="loading" class="message">Loading…</p>
      <p v-else-if="error || !resource" class="message error">
        {{ error }}
        <RouterLink :to="{ name: 'ResourceHome' }">Back to the list</RouterLink>
      </p>

      <template v-else>
        <!-- Top half: resource details -->
        <div class="window details">
          <div class="titlebar">
            <RouterLink :to="{ name: 'ResourceHome' }" class="nav-btn">
              ← Back
            </RouterLink>
            <span>{{ resource.name }}</span>
            <span class="muted">#{{ resource.id }}</span>
          </div>
          <div class="content">
            <dl class="info">
              <dt>Description</dt>
              <dd>{{ resource.description }}</dd>

              <dt>Available from</dt>
              <dd>{{ formatDate(resource.availableFrom) }}</dd>

              <dt>Available until</dt>
              <dd>{{ formatDate(resource.availableUntil) }}</dd>

              <dt>Period</dt>
              <dd>{{ availableDays }}</dd>

              <dt>Booked</dt>
              <dd>
                {{ booked.length }}
                {{ booked.length === 1 ? 'time' : 'times' }}
              </dd>
            </dl>
            <div v-if="canDelete" class="delete-row">
              <button
                :disabled="deleting"
                class="btn btn-danger btn-sm"
                type="button"
                @click="onDelete"
              >
                {{
                  confirmDelete
                    ? 'Sure? Click again to delete'
                    : 'Delete resource'
                }}
              </button>
              <button
                v-if="confirmDelete"
                class="btn btn-outline-secondary btn-sm"
                type="button"
                @click="confirmDelete = false"
              >
                Cancel
              </button>
              <span v-if="deleteError" class="delete-error">{{
                deleteError
              }}</span>
            </div>
          </div>
        </div>
        <template v-if="keycloak.authenticated">
          <button
            class="btn btn-primary btn-sm"
            type="button"
            @click="toggleForm"
          >
            {{ showForm ? 'Cancel' : 'Book this resource' }}
          </button>
          <form
            v-if="showForm"
            class="add-form"
            @submit.prevent="submitBooking"
          >
            <label class="form-label">
              Available from
              <input
                v-model="bookStart"
                :max="maxTime"
                :min="minTime"
                class="form-control form-control-sm"
                required
                type="datetime-local"
              />
            </label>
            <label class="form-label">
              Available until
              <input
                v-model="bookEnd"
                :max="maxTime"
                :min="bookStart || minTime"
                class="form-control form-control-sm"
                required
                type="datetime-local"
              />
            </label>
            <p v-if="createError" class="message error">{{ createError }}</p>
            <button
              :disabled="saving"
              class="btn btn-success btn-sm"
              type="submit"
            >
              {{ saving ? 'Booking…' : 'Book' }}
            </button>
          </form>
        </template>
        <!-- Bottom half: week calendar -->
        <div class="window calendar">
          <div class="titlebar">
            <button type="button" class="nav-btn" @click="changeWeek(-1)">
              ‹ Prev
            </button>
            <span>{{ weekLabel }}</span>
            <button type="button" class="nav-btn" @click="changeWeek(1)">
              Next ›
            </button>
          </div>

          <div class="cal-head">
            <div class="gutter" />
            <div
              v-for="day in days"
              :key="day.toDateString()"
              class="day-name"
              :class="{ today: isToday(day) }"
            >
              {{
                day.toLocaleDateString([], {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })
              }}
            </div>
          </div>

          <div ref="calBody" class="cal-body">
            <div class="cal-grid" :style="{ height: `${24 * HOUR_HEIGHT}px` }">
              <div class="gutter">
                <div
                  v-for="hour in hours"
                  :key="hour"
                  class="hour-label"
                  :style="{ top: `${hour * HOUR_HEIGHT}px` }"
                >
                  {{ String(hour).padStart(2, '0') }}:00
                </div>
              </div>

              <div
                v-for="day in days"
                :key="day.toDateString()"
                class="day-col"
                :style="{ backgroundSize: `100% ${HOUR_HEIGHT}px` }"
              >
                <div
                  v-for="block in availableBlocks(day)"
                  :key="block.key"
                  class="available"
                  :style="{
                    top: `${block.top}px`,
                    height: `${block.height}px`,
                  }"
                />
                <div
                  v-for="block in bookedBlocks(day)"
                  :key="block.key"
                  class="block"
                  :style="{
                    top: `${block.top}px`,
                    height: `${block.height}px`,
                  }"
                  :title="`Booked ${block.label}`"
                >
                  <span class="block-title">Booked</span>
                  <span class="block-time">{{ block.label }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="legend">
          <span><i class="swatch available-swatch" /> Available</span>
          <span><i class="swatch booked-swatch" /> Booked</span>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

.page {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #e9ecef;
  font-family: system-ui, sans-serif;
}

.container {
  width: 900px;
  max-width: 95vw;
  height: 90vh;
  background: #ffffff;
  border: 2px solid #343a40;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Shared window look */
.window {
  background: #f8f9fa;
  border: 1px solid #6c757d;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
  min-height: 0;
}

.details {
  flex: 0 0 auto;
}

.calendar {
  flex: 1 1 auto;
}

.titlebar {
  background: #343a40;
  color: #fff;
  font-size: 12px;
  padding: 4px 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 3px 3px 0 0;
  flex-shrink: 0;
}

.muted {
  opacity: 0.85;
}

.nav-btn {
  background: none;
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 3px;
  color: #fff;
  font: inherit;
  padding: 1px 8px;
  cursor: pointer;
  text-decoration: none;
}

.nav-btn:hover {
  background: rgba(255, 255, 255, 0.15);
}

/* ---------- Details ---------- */
.content {
  padding: 16px;
  overflow-y: auto;
}

.info {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 10px 24px;
  margin: 0;
  font-size: 14px;
  color: #333;
}

.info dt {
  font-weight: 600;
  color: #6c757d;
}

.info dd {
  margin: 0;
}

/* ---------- Calendar ---------- */
.cal-head,
.cal-grid {
  display: grid;
  grid-template-columns: 50px repeat(7, 1fr);
}

.cal-head {
  border-bottom: 1px solid #ced4da;
  background: #fff;
  overflow-y: hidden;
  scrollbar-gutter: stable;
  flex-shrink: 0;
}

.day-name {
  font-size: 11px;
  text-align: center;
  padding: 4px 0;
  color: #495057;
  border-left: 1px solid #e9ecef;
}

.day-name.today {
  font-weight: 700;
  color: #0d6efd;
}

.cal-body {
  flex: 1;
  overflow-y: auto;
  scrollbar-gutter: stable;
  background: #fff;
}

.cal-grid {
  position: relative;
}

.gutter {
  position: relative;
}

.hour-label {
  position: absolute;
  right: 6px;
  font-size: 10px;
  color: #868e96;
  transform: translateY(-50%);
}

.hour-label:first-child {
  transform: none;
}

.day-col {
  position: relative;
  border-left: 1px solid #e9ecef;
  background-image: linear-gradient(#e9ecef 1px, transparent 1px);
}

/* When the resource can be booked */
.available {
  position: absolute;
  left: 0;
  right: 0;
  background: rgba(25, 135, 84, 0.12);
}

/* When it is already booked */
.block {
  position: absolute;
  left: 2px;
  right: 2px;
  background: #343a40;
  color: #fff;
  border-radius: 3px;
  padding: 2px 4px;
  font-size: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  z-index: 1;
}

.block-title {
  font-weight: 600;
}

.block-time {
  opacity: 0.9;
}

.legend {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #495057;
  flex-shrink: 0;
}

.swatch {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 2px;
  vertical-align: -2px;
  margin-right: 4px;
}

.available-swatch {
  background: rgba(25, 135, 84, 0.25);
}

.booked-swatch {
  background: #343a40;
}

.delete-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
}

.delete-error {
  font-size: 12px;
  color: #c0392b;
}

.book-btn {
  align-self: flex-start;
  flex-shrink: 0;
}

.add-form {
  flex-shrink: 0;
  display: flex;
  gap: 8px;
  align-items: flex-end;
  padding: 8px;
  border: 1px solid #6c757d;
  border-radius: 4px;
  background: #f8f9fa;
  font-size: 12px;
}

.add-form .form-label {
  margin: 0;
}

.add-form .message {
  margin: 0;
}

.message {
  margin: auto;
  font-size: 14px;
  color: #6c757d;
  text-align: center;
}

.message.error {
  color: #c0392b;
}
</style>
