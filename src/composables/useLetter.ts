import { ref, shallowRef } from 'vue'
import type { Letter } from '@/types/letter'

export function useLetter() {
  const letter = shallowRef<Letter | null>(null)
  const loading = ref(false)
  const error = ref('')

  async function unlock(code: string): Promise<boolean> {
    loading.value = true
    error.value = ''
    try {
      const res = await fetch('/api/letter/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        error.value = data.error ?? 'Something broke. Try again.'
        return false
      }
      letter.value = data.letter as Letter
      return true
    } catch {
      error.value = 'Cannot reach the server.'
      return false
    } finally {
      loading.value = false
    }
  }

  return { letter, loading, error, unlock }
}
