export function downloadPage(html: string, link = document.createElement('a')) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  link.href = url
  link.download = 'landing-page.html'
  try {
    link.click()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
