<script>
import { api, formatRange } from '../api.js'
import { toast } from '../toast.js'

const emptyForm = () => ({ teacherName: '', subject: '', room: '', startTime: '', endTime: '', capacity: 20 })

export default {
  data() {
    return { lessons: [], form: emptyForm(), loading: true, saving: false, rooms: ['A1', 'C1', 'D2', 'Gyakorló Terem'] }
  },
  mounted() {
    this.load()
  },
  methods: {
    formatRange,
    async load() {
      try {
        this.lessons = await api('/lessons')
      } catch (e) {
        toast.error(e.message)
      } finally {
        this.loading = false
      }
    },
    async create() {
      this.saving = true
      try {
        await api('/lessons', {
          method: 'POST',
          body: {
            ...this.form,
            capacity: Number(this.form.capacity),
            // a datetime-local helyi időt ad, ISO-ra (UTC) alakítjuk
            startTime: new Date(this.form.startTime).toISOString(),
            endTime: new Date(this.form.endTime).toISOString(),
          },
        })
        toast.success('Az óra sikeresen meghirdetve.')
        this.form = emptyForm()
        this.load()
      } catch (e) {
        toast.error(e.message) // pl. teremütközés
      } finally {
        this.saving = false
      }
    },
    async remove(l) {
      if (!confirm(`Biztosan törlöd: ${l.subject} (${l.room})? A hozzá tartozó jelentkezések is törlődnek.`)) return
      try {
        await api(`/lessons/${l.id}`, { method: 'DELETE' })
        toast.success('Az óra törölve.')
        this.load()
      } catch (e) {
        toast.error(e.message)
      }
    },
  },
}
</script>
