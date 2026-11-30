import { useRef, useState } from 'react'
import { AudioLines, Check, ChevronDown, Download, FileAudio, Headphones, Music2, Play, Plus, SlidersHorizontal, Sparkles, Upload, WandSparkles, X } from 'lucide-react'

type Remix = { id: number; title: string; style: string; detail: string; color: string }

const presets = [
  { name: 'PHONK', desc: 'Тяжёлый бас и резкий ритм', tag: 'Энергичный' },
  { name: 'DRILL', desc: 'Холодные 808 и плотные ударные', tag: 'Тёмный' },
  { name: 'HOUSE', desc: 'Танцевальный грув и атмосфера', tag: 'Клубный' },
  { name: 'TRAP', desc: 'Современный бит и широкие синты', tag: 'Мощный' },
  { name: 'DNB', desc: 'Быстрый брейкбит и бас', tag: 'Эксперимент' },
  { name: 'AMBIENT', desc: 'Воздушные текстуры и пространство', tag: 'Атмосферный' },
]

export default function App() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [genre, setGenre] = useState('PHONK')
  const [vocal, setVocal] = useState('Сохранить оригинал')
  const [intensity, setIntensity] = useState(65)
  const [bpm, setBpm] = useState('AI определит автоматически')
  const [created, setCreated] = useState(false)
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)

  const chooseFile = (selected?: File) => {
    if (!selected) return
    if (!selected.type.startsWith('audio/')) {
      alert('Пожалуйста, выбери аудиофайл.')
      return
    }
    if (url) URL.revokeObjectURL(url)
    setFile(selected)
    setUrl(URL.createObjectURL(selected))
    setCreated(false)
  }

  const createRemixes = () => {
    if (!file) return
    setBusy(true)
    setCreated(false)
    // Frontend prototype: connect the real audio-generation API in the next stage.
    window.setTimeout(() => { setBusy(false); setCreated(true) }, 1400)
  }

  const variants: Remix[] = [
    { id: 1, title: 'MAIN VERSION', style: genre, detail: 'Основная версия в выбранном жанре', color: 'violet' },
    { id: 2, title: 'DARK FLIP', style: 'DARK ' + genre, detail: 'Более тёмная и плотная интерпретация', color: 'silver' },
    { id: 3, title: 'FUTURE EXPERIMENT', style: 'FUTURE', detail: 'Неожиданная экспериментальная версия', color: 'pink' },
    { id: 4, title: 'AFTERHOURS', style: 'AFTERHOURS', detail: 'Атмосферная ночная версия', color: 'blue' },
  ]

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><AudioLines size={21}/></span><span>AI REMIX <b>STUDIO</b></span></a>
        <div className="top-right"><span className="status-dot"/> STUDIO MODE <span className="version">BETA 0.1</span></div>
      </header>

      <section className="hero">
        <div className="eyebrow"><span/> YOUR VOICE. REIMAGINED.</div>
        <h1>ПЕРЕСОЗДАЙ<br/><em>ЗВУЧАНИЕ.</em></h1>
        <p>Загрузи вокал. Выбери настроение. Позволь AI представить его совершенно по-новому.</p>
        <div className="hero-line"><span>01 / SOURCE</span><i/><span>02 / DIRECTION</span><i/><span>03 / REMIX</span></div>
      </section>

      <section className="workspace">
        <div className="section-heading"><div><span className="number">01</span><div><h2>ИСХОДНЫЙ ВОКАЛ</h2><p>Загрузи акапеллу, с которой будем работать</p></div></div><span className="required">REQUIRED</span></div>
        <input ref={inputRef} type="file" accept="audio/*" hidden onChange={e => chooseFile(e.target.files?.[0])}/>
        {!file ? <button className="dropzone" onClick={() => inputRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); chooseFile(e.dataTransfer.files[0]) }}>
          <span className="upload-icon"><Upload size={23}/></span><strong>Перетащи аудиофайл сюда</strong><span>или <u>выбери файл на устройстве</u></span><small>MP3 · WAV · M4A · FLAC · до 100 МБ</small>
        </button> : <div className="file-card"><div className="file-icon"><FileAudio/></div><div className="file-info"><b>{file.name}</b><span>{(file.size / 1024 / 1024).toFixed(2)} MB · Исходный вокал</span></div><button className="icon-btn" onClick={() => { setFile(null); URL.revokeObjectURL(url); setUrl(''); setCreated(false) }} aria-label="Удалить файл"><X size={18}/></button></div>}
        {file && <div className="audio-preview"><button className="play-btn" onClick={() => { const audio = document.getElementById('source-audio') as HTMLAudioElement; if (playing) audio.pause(); else void audio.play(); setPlaying(!playing) }}><Play size={16} fill="currentColor"/></button><div className="waveform">{Array.from({length:54}, (_,i) => <i key={i} style={{height: (12 + Math.abs(Math.sin(i*2.13)*37 + Math.cos(i*.47)*20))+'px'}}/>)}</div><span>PREVIEW</span><audio id="source-audio" src={url} onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)}/></div>}

        <div className="section-heading second"><div><span className="number">02</span><div><h2>НАПРАВЛЕНИЕ ЗВУКА</h2><p>AI подготовит четыре разные интерпретации</p></div></div><span className="optional">CUSTOMIZE</span></div>
        <div className="field-label">ВЫБЕРИ ОСНОВНОЙ ЖАНР</div>
        <div className="genre-grid">{presets.map(p => <button key={p.name} className={'genre-card '+(genre===p.name?'selected':'')} onClick={() => {setGenre(p.name);setCreated(false)}}><span>{p.name}</span><small>{p.desc}</small><label>{p.tag}</label>{genre===p.name && <Check className="genre-check" size={16}/>}</button>)}</div>

        <div className="settings-grid">
          <div className="setting"><div className="field-label">ОБРАБОТКА ВОКАЛА</div><div className="select-wrap"><select value={vocal} onChange={e => {setVocal(e.target.value);setCreated(false)}}><option>Сохранить оригинал</option><option>AI vocal polish</option><option>Креативная обработка</option></select><ChevronDown size={16}/></div><small>Как AI будет работать с голосом</small></div>
          <div className="setting"><div className="field-label">ТЕМП</div><div className="select-wrap"><select value={bpm} onChange={e => setBpm(e.target.value)}><option>AI определит автоматически</option><option>Медленный · 70–95 BPM</option><option>Средний · 96–125 BPM</option><option>Быстрый · 126–175 BPM</option></select><ChevronDown size={16}/></div><small>Темп будущего ремикса</small></div>
        </div>
        <div className="intensity"><div><span className="field-label">СТЕПЕНЬ ПРЕОБРАЖЕНИЯ</span><b>{intensity}%</b></div><input type="range" min="0" max="100" value={intensity} onChange={e => setIntensity(Number(e.target.value))}/><div className="range-labels"><span>БЛИЖЕ К ОРИГИНАЛУ</span><span>СМЕЛЫЙ РЕМИКС</span></div></div>

        <button className="create-btn" disabled={!file || busy} onClick={createRemixes}>{busy ? <><span className="spinner"/> ГОТОВИМ СТУДИЮ...</> : <><WandSparkles size={18}/> СОЗДАТЬ 4 РЕМИКСА <span>→</span></>}</button>
        {!file && <p className="hint">Сначала загрузи исходный вокал</p>}
        {created && <div className="prototype-note"><Sparkles size={17}/> Интерфейс готов. Для реальной генерации ремиксов необходимо подключить AI audio backend — сейчас это демонстрационный режим.</div>}
      </section>

      <section className="results">
        <div className="section-heading"><div><span className="number">03</span><div><h2>ТВОИ РЕМИКСЫ</h2><p>Четыре версии — четыре новых звучания</p></div></div><span className="optional">4 VERSIONS</span></div>
        <div className="result-grid">{variants.map((v) => <article className={'result-card '+v.color} key={v.id}><div className="result-top"><span>VERSION 0{v.id}</span><span className="result-symbol"><Music2 size={17}/></span></div><div className="result-art"><AudioLines size={37}/><div className="art-ring"/></div><h3>{v.title}</h3><b>{v.style}</b><p>{v.detail}</p><div className="result-bottom"><span><Headphones size={14}/> {file ? 'SOURCE READY' : 'WAITING FOR SOURCE'}</span><button disabled={!created} title="Скачать после подключения AI"><Download size={16}/></button></div></article>)}</div>
        <p className="export-note"><SlidersHorizontal size={15}/> Экспорт готовых треков: WAV + MP3 · Полная длина исходного вокала</p>
      </section>
      <footer><span>AI REMIX STUDIO © 2026</span><span>BUILT FOR SOUND WITHOUT LIMITS</span></footer>
    </main>
  )
}