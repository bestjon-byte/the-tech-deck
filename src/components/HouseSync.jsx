import { useEffect } from 'react'
import { useStorage, useMutation } from '../liveblocks.config'
import { useHouse, saveHouse } from '../lib/house'

// 🏠 Being in a room puts you in that room's house (see lib/house.js). A room
// that hasn't got one yet gets the host's. Mounted in every room, phones and TV.
export default function HouseSync({ isHost }) {
  const mine = useHouse()
  const loaded = useStorage(() => true) ?? false
  const id = useStorage((root) => root.house?.id ?? null)
  const name = useStorage((root) => root.house?.name ?? null)
  const giveHouse = useMutation(({ storage }, house) => {
    if (!storage.get('house')) storage.set('house', house)
  }, [])
  useEffect(() => {
    if (!loaded) return
    if (id) saveHouse({ id, name })
    else if (isHost && mine) giveHouse(mine)
  }, [loaded, id, name, isHost, mine, giveHouse])
  return null
}
