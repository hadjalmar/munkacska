<script>
import { auth } from './auth.js'
import { toast } from './toast.js'
import { router } from './router.js'
import LoginView from './views/LoginView.vue'
import RegisterView from './views/RegisterView.vue'
import LessonsView from './views/LessonsView.vue'
import ScheduleView from './views/ScheduleView.vue'
import AdminView from './views/AdminView.vue'

const routes = {
  '/belepes': { view: LoginView, guest: true },
  '/regisztracio': { view: RegisterView, guest: true },
  '/orak': { view: LessonsView, auth: true },
  '/menetrend': { view: ScheduleView, auth: true },
  '/admin': { view: AdminView, auth: true, admin: true },
}

export default {
  data() {
    return { auth, toast, router, menuOpen: false }
  },
  computed: {
    // Útvonalvédelem: belépés / szerepkör szerint átirányít
    effectivePath() {
      const home = !auth.token ? '/belepes' : auth.isAdmin ? '/admin' : '/orak'
      const r = routes[router.path]
      if (!r) return home
      if (r.auth && !auth.token) return '/belepes'
      if (r.guest && auth.token) return home
      if (r.admin && !auth.isAdmin) return home
      return router.path
    },
    view() {
      return routes[this.effectivePath].view
    },
  },
  watch: {
    effectivePath: {
      immediate: true,
      handler(p) {
        if (p !== router.path) router.replace(p)
        this.menuOpen = false
      },
    },
  },
  methods: {
    logout() {
      auth.clear()
      this.menuOpen = false
      toast.success('Sikeresen kijelentkeztél.')
    },
    linkClass(p) {
      return ['rounded px-2 py-1 hover:bg-indigo-600', this.effectivePath === p ? 'bg-indigo-800' : '']
    },
  },
}
</script>

