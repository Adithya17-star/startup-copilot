// Only included in the sandboxed editing document. The host validates each edit.
export const canvasScript=`
;(()=>{
  let dragged
  const controls=Array.from(document.querySelectorAll('[data-edit]'))
  addEventListener('message',event=>{
    if(event.source!==parent||typeof event.data?.selected!=='string')return
    for(const button of controls)
      button.parentElement.classList.toggle('chosen',button.dataset.edit===event.data.selected)
  })
  for(const button of controls){
    const block=button.parentElement,editBlock=button.dataset.edit
    block.addEventListener('click',event=>{
      if(event.target.closest('.block')===block&&!event.target.closest('button,a,summary,input,select,textarea'))
        parent.postMessage({editBlock},'*')
    })
    if(!button.draggable)continue
    button.ondragstart=e=>{
      dragged=editBlock
      e.dataTransfer.setData('text/plain',editBlock)
      e.dataTransfer.effectAllowed='move'
    }
    button.ondragend=()=>{dragged=undefined}
    block.addEventListener('dragover',e=>{
      if(dragged){e.stopPropagation();e.preventDefault()}
    })
    block.addEventListener('drop',e=>{
      if(!dragged)return
      e.stopPropagation();e.preventDefault()
      if(dragged!==editBlock)parent.postMessage({editBlock:dragged,swap:editBlock},'*')
      dragged=undefined
    })
    const grip=block.querySelector(':scope > .resize')
    let width,initial,x,previous
    grip.onpointerdown=e=>{
      grip.setPointerCapture(e.pointerId)
      previous=block.style.width
      initial=block.getBoundingClientRect().width
      x=e.clientX
      width=undefined
    }
    grip.onpointermove=e=>{
      if(!grip.hasPointerCapture(e.pointerId))return
      width=Math.max(30,Math.min(100,Math.round((initial+e.clientX-x)*100/block.parentElement.clientWidth)))
      block.style.width=width+'%'
    }
    grip.onpointercancel=()=>{block.style.width=previous}
    grip.onpointerup=()=>{if(width)parent.postMessage({editBlock,resize:width},'*')}
  }
})();
`
