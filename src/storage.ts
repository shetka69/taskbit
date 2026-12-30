import { useEffect, useState } from 'react'

export type Task = { id: string; title: string; done: boolean }
type Data = { tasks: Task[]; daylight: boolean; sound: boolean }
const key = 'taskbit:v1'

const initial: Data = {
  tasks: [
    { id: '1', title: 'Закончить макет сайта', done: false },
    { id: '2', title: 'Купить продукты на ужин', done: false },
    { id: '3', title: 'Почитать 20 минут', done: false },
    { id: '4', title: 'Сделать зарядку', done: true },
    { id: '5', title: 'Полить растения', done: true },
  ],
  daylight: false,
  sound: false,
}

function load() {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return { data: initial, failed: false }
    const data: Data = JSON.parse(raw)
    if (Array.isArray(data.tasks) && data.tasks.every(t =>
      typeof t.id === 'string' && typeof t.title === 'string' && typeof t.done === 'boolean'
    ) && typeof data.daylight === 'boolean' && typeof data.sound === 'boolean') {
      return { data, failed: false }
    }
  } catch {
    // Storage can be blocked by browser settings.
  }
  return { data: { ...initial, tasks: [] }, failed: true }
}

export function useTaskData() {
  const [snapshot] = useState(load)
  const [data, setData] = useState(snapshot.data)
  const [failed, setFailed] = useState(snapshot.failed)
  useEffect(() => {
    if (data === snapshot.data) return
    try {
      localStorage.setItem(key, JSON.stringify(data))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [data, snapshot])
  return { data, setData, failed }
}
