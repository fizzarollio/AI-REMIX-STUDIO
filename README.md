# AI REMIX STUDIO

AI-powered remix creation studio.

## Stack
- React + TypeScript + Vite
- Responsive mobile-first interface
- Audio file upload and local preview
- Remix direction controls and four result slots

## Development
```bash
npm install
npm run dev
```

## Current status
The first frontend prototype is in place. Upload and local audio preview work in the browser. The remix-generation action is currently a UI demonstration; a real AI audio-processing backend, job queue, storage, and WAV/MP3 export pipeline still need to be connected.

## Product decisions
- Mobile-first PWA
- Black, violet, and silver visual identity
- Full source-vocal duration
- Four remix directions: two core genre versions and two experimental versions
- User-adjustable vocal processing, tempo, and transformation intensity
- Final export formats: WAV and MP3
