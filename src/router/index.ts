import { createRouter, createWebHistory } from 'vue-router';

const INITIAL_TITLE = document.title;

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Home',
      component: () => import('@/view/HomeView.vue'),
      meta: { title: 'Home' },
    },
  ],
});

router.beforeEach((to) => {
  const { title } = to.meta;

  const resolvedTitle = typeof title === 'function' ? title(to) : title;
  document.title = `${resolvedTitle} \u00B7 ${INITIAL_TITLE}`;
});

export default router;
