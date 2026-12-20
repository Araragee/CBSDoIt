import { createApp } from 'vue'
// Self-hosted variable fonts: no third-party request, and they arrive with the app.
// Fraunces "full" carries the opsz + SOFT axes (crisp display sizes, softer letterforms).
import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/fraunces/full-italic.css'
import '@fontsource-variable/caveat'
import '@fontsource-variable/plus-jakarta-sans'
import './index.css'
import App from './App.vue'

// Hold the first paint until the fonts are in, so the gate's intro animation
// doesn't play in a fallback face and then jump. Capped so a slow network
// still gets the page.
const faces = [
  '400 1em "Plus Jakarta Sans Variable"',
  '300 1em "Fraunces Variable"',
  'italic 300 1em "Fraunces Variable"',
  '500 1em "Caveat Variable"',
]
const fontsIn = Promise.all(faces.map((f) => document.fonts.load(f))).catch(() => {})
const cap = new Promise((resolve) => setTimeout(resolve, 1500))

Promise.race([fontsIn, cap]).then(() => createApp(App).mount('#app'))
