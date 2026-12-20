import init, {type Database} from 'sql.js'
import wasm from 'sql.js/dist/sql-wasm-browser.wasm?url'
import {initialize, type Connection, type Cell} from '../../server/schema'
import {ventureStore} from '../../server/store'

export type Store = ReturnType<typeof ventureStore>
const engine=init({locateFile:()=>wasm})
const file='venture-data'
const bind=(args:Cell[])=>args.map(x=>typeof x==='bigint'?Number(x):x)

// Each statement is released immediately. No open cursors survive an IndexedDB write.
function connection(db:Database):Connection {
  let active=false
  return {
    get isTransaction(){return active},
    exec(sql){
      db.exec(sql)
      if(sql==='BEGIN IMMEDIATE')active=true
      if(sql==='COMMIT'||sql==='ROLLBACK')active=false
    },
    close:()=>db.close(),
    prepare(sql){
      function all(...args:Cell[]){
        const statement=db.prepare(sql)
        try{
          statement.bind(bind(args))
          const rows=[]
          while(statement.step())rows.push(statement.getAsObject())
          return rows
        }finally{statement.free()}
      }
      return {
        all,iterate:all,get:(...args)=>all(...args)[0],
        run(...args){
          db.run(sql,bind(args))
          return {lastInsertRowid:db.exec('SELECT last_insert_rowid()')[0].values[0][0]}
        },
      }
    },
  }
}

function open(){
  return new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('startup-copilot.pages.v1',1)
    req.onupgradeneeded=()=>req.result.createObjectStore(file)
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(Error('storage_error'))
  })
}

// Read, validate and persist within a single serializable browser transaction.
// Other tabs cannot overwrite a newer revision using a stale in-memory copy.
export async function access<T>(write:boolean, seed:(repo:Store)=>void, work:(repo:Store)=>T, signal?:AbortSignal){
  const {Database}=await engine
  const idb=await open()
  try{
    return await new Promise<T>((resolve,reject)=>{
      signal?.throwIfAborted()
      const tx=idb.transaction(file,'readwrite')
      const table=tx.objectStore(file)
      const read=table.get('snapshot')
      let result:T
      tx.onabort=()=>reject(Error('storage_error'))
      tx.oncomplete=()=>resolve(result)
      read.onsuccess=()=>{
        let db:Database|undefined
        try{
          signal?.throwIfAborted()
          db=new Database(read.result)
          db.run('PRAGMA foreign_keys=ON')
          const conn=connection(db)
          initialize(conn)
          const repo=ventureStore(conn)
          if(!read.result)seed(repo)
          result=work(repo)
          if(write||!read.result)table.put(db.export(),'snapshot')
        }catch(error){reject(error);tx.abort()}
        finally{db?.close()}
      }
    })
  }finally{idb.close()}
}

export async function reset(){
  const idb=await open()
  try{
    await new Promise<void>((resolve,reject)=>{
      const tx=idb.transaction(file,'readwrite')
      tx.objectStore(file).delete('snapshot')
      tx.oncomplete=()=>resolve()
      tx.onabort=()=>reject(Error('storage_error'))
    })
  }finally{idb.close()}
  for(const key of Object.keys(localStorage)){
    if(key.startsWith('startup-copilot.pages.'))localStorage.removeItem(key)
  }
}
