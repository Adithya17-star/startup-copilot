import { Download, Globe } from 'lucide-react'
import { downloadPage } from '../../lib/download'
import { Card } from '../ui'

export default function WebsitePanel({ html }: { html: string }) {
  return <Card title="Local preview" icon={Globe}>
    <iframe srcDoc={html} title="Landing page preview" sandbox="" referrerPolicy="no-referrer"/>
    <div className="spread"><p>Draft only. Review before sharing.</p>
      <button className="primary" onClick={() => downloadPage(html)}><Download/>Download HTML</button>
    </div>
  </Card>
}
