import {openDatabase} from './database.ts'
import {ventureStore} from './store.ts'
export {VentureError} from './store.ts'

export function repository(path:string) {
  return ventureStore(openDatabase(path))
}
