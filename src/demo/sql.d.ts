declare module 'sql.js' {
  type Bind = (number|string|null|Uint8Array)[]
  type Statement = {
    bind(values:Bind):void
    step():boolean
    getAsObject():Record<string,number|string|Uint8Array|null>
    free():void
  }
  export interface Database {
    run(query:string, args?:Bind):void
    exec(query:string):{values:number[][]}[]
    prepare(query:string):Statement
    export():Uint8Array
    close():void
  }
  export default function init(options:{locateFile:()=>string}):Promise<{Database:new(data?:Uint8Array)=>Database}>
}
