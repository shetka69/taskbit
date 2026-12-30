import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CalendarDays, Check, ListChecks, Moon, Plus, Sun, Trash2, Undo2, Volume2, VolumeX } from 'lucide-react'
import ClickSpark, { type ClickSparkHandle } from './components/ClickSpark'
import CountUp from './components/CountUp'
import { useTaskData, type Task } from './storage'
import { chime } from './chime'

const filters = ['Все', 'Активные', 'Выполненные'] as const
const format = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', month: 'long', day: 'numeric' })

function Today() {
  const [date, setDate] = useState(() => format.format(new Date()))
  useEffect(() => {
    const timer = setInterval(() => setDate(format.format(new Date())), 60000)
    return () => clearInterval(timer)
  }, [])
  return <div className="date"><CalendarDays size={16} />{date[0].toUpperCase() + date.slice(1)}</div>
}

export default function App() {
  const { data, setData, failed } = useTaskData()
  const { tasks, daylight, sound } = data
  const [filter, setFilter] = useState<typeof filters[number]>('Все')
  const [draft, setDraft] = useState('')
  const [removed, setRemoved] = useState<{ task: Task; index: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const sparks = useRef<ClickSparkHandle>(null)
  const list = useRef<HTMLUListElement>(null)
  const done = tasks.filter(task => task.done).length
  const counts = [tasks.length, tasks.length - done, done]
  const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0
  const visible = tasks.filter(task => filter === 'Все' || task.done === (filter === 'Выполненные'))

  useEffect(() => {
    if (!removed) return
    const timeout = setTimeout(() => setRemoved(null), 5500)
    return () => clearTimeout(timeout)
  }, [removed])

  function add(event: FormEvent) {
    event.preventDefault()
    const title = draft.trim()
    input.current?.focus()
    if (!title) return
    const task = { id: crypto.randomUUID(), title, done: false }
    setData({ ...data, tasks: [task, ...tasks] })
    if (filter === 'Выполненные') setFilter('Все')
    setDraft('')
  }

  function toggle(task: Task, checkbox: HTMLInputElement) {
    setData({ ...data, tasks: tasks.map(t => t.id === task.id ? { ...t, done: !t.done } : t) })
    if (!task.done) {
      const box = checkbox.getBoundingClientRect()
      const origin = list.current!.getBoundingClientRect()
      sparks.current?.spark(box.x - origin.x + box.width / 2, box.y - origin.y + box.height / 2)
      if (sound) chime()
    }
  }

  function remove(task: Task) {
    setRemoved({ task, index: tasks.indexOf(task) })
    setData({ ...data, tasks: tasks.filter(t => t.id !== task.id) })
  }

  function undo() {
    if (!removed) return
    const restored = [...tasks]
    restored.splice(removed.index, 0, removed.task)
    setData({ ...data, tasks: restored })
    setRemoved(null)
  }

  const soundLabel = sound ? 'Выключить звук' : 'Включить звук'
  const themeLabel = daylight ? 'Тёмная тема' : 'Светлая тема'

  return (
    <div className={daylight ? 'app day' : 'app'}>
      <header>
        <div className="brand"><img src="./mark.svg" alt="" />Taskbit</div>
        <div className="controls">
          <button title={soundLabel} aria-label={soundLabel} onClick={() => {
            setData({ ...data, sound: !sound })
            if (!sound) chime()
          }}>{sound ? <Volume2 /> : <VolumeX />}</button>
          <button title={themeLabel} aria-label={themeLabel}
            onClick={() => setData({ ...data, daylight: !daylight })}>
            {daylight ? <Moon /> : <Sun />}
          </button>
        </div>
      </header>

      <main>
        <div className="heading">
          <div><h1>Мои задачи</h1><Today /></div>
          <img className="cat" src="./nap.svg" alt="" />
        </div>
        <div className="progress">
          <div className="summary">
            <span>Выполнено <b>{done} из {tasks.length}</b></span>
            <CountUp to={percent} suffix="%" duration={0.45} />
          </div>
          <div className="track" role="progressbar" aria-label="Выполнено" aria-valuenow={percent}>
            <div style={{ width: percent + '%' }} />
          </div>
        </div>
        <form onSubmit={add}>
          <input ref={input} value={draft} onChange={event => setDraft(event.target.value)}
            aria-label="Новая задача" placeholder="Что нужно сделать?" maxLength={300} />
          <button className="add" aria-label="Добавить" type="submit">
            <Plus size={21} strokeWidth={2.5} /><span>Добавить</span>
          </button>
        </form>
        {failed && <p role="alert">Хранилище недоступно. Изменения могут не сохраниться.</p>}
        <div className="filters" role="group" aria-label="Фильтр задач">
          {filters.map((name, i) => (
            <button key={name} onClick={() => setFilter(name)} aria-pressed={name === filter}>
              {name}<span>{counts[i]}</span>
            </button>
          ))}
        </div>
        <div className="items">
          <ClickSpark ref={sparks} shape="star" sparkCount={8} sparkSize={7}
            sparkRadius={30} sparkColor={['#be92ff', '#ffd273', '#ff96d9']} duration={450}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }} />
          <ul ref={list} aria-label="Задачи">
            {visible.map(task => (
              <li key={task.id}>
                <label>
                  <span className="box">
                    <input type="checkbox" checked={task.done} onChange={e => toggle(task, e.target)} />
                    {task.done && <Check size={16} strokeWidth={3.5} />}
                  </span>
                  <span className="title">{task.title}</span>
                </label>
                <button className="delete" aria-label={'Удалить «' + task.title + '»'}
                  title="Удалить" onClick={() => remove(task)}><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
          {!visible.length && <div className="empty" role="status">
            <ListChecks size={30} />
            {!tasks.length ? 'Добавьте первую задачу' :
              filter === 'Активные' ? 'Все задачи выполнены!' : 'Пока нет выполненных задач'}
          </div>}
        </div>
      </main>
      {removed && <div className="toast" role="status">
        Задача удалена<button onClick={undo}><Undo2 size={16} />Отменить</button>
      </div>}
    </div>
  )
}
