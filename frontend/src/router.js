import { reactive } from 'vue'

const current = () => window.location.hash.slice(1) || '/'

export const router = reactive({
  path: current(),
  push(p) {
    window.location.hash = '#' + p
  },
  replace(p) {
    window.location.replace('#' + p)
  },
})

window.addEventListener('hashchange', () => {
  router.path = current()
})