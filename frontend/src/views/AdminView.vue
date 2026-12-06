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
            startTime: new Date(this.form.startTime).toISOString(),
            endTime: new Date(this.form.endTime).toISOString(),
          },
        })
        toast.success('Az óra sikeresen meghirdetve.')
        this.form = emptyForm()
        this.load()
      } catch (e) {
        toast.error(e.message) 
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
<template>
      <div class="space-y-8">
    <section class="rounded-xl bg-white p-5 shadow">
      <h1 class="mb-4 text-xl font-bold">Új óra meghirdetése</h1>
      <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="create">
        <div>
          <label class="mb-1 block text-sm font-medium">Tanár neve</label>
          <input v-model="form.teacherName" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium">Tantárgy</label>
          <input v-model="form.subject" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium">Terem</label>
          <input v-model="form.room" list="rooms" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
          <datalist id="rooms"><option v-for="r in rooms" :key="r" :value="r" /></datalist>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium">Max. létszám</label>
          <input v-model="form.capacity" type="number" min="1" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium">Kezdés</label>
          <input v-model="form.startTime" type="datetime-local" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium">Befejezés</label>
          <input v-model="form.endTime" type="datetime-local" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div class="sm:col-span-2">
          <button :disabled="saving" class="w-full rounded-lg bg-indigo-600 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 sm:w-auto sm:px-6">
            {{ saving ? 'Mentés…' : 'Óra meghirdetése' }}
          </button>
        </div>
      </form>
    </section>
</template>