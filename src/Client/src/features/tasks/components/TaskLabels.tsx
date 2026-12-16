import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { STATUS_BADGE, statusFromName } from '../taskEnums'

// الباك يرسل الأسماء بالعربية. نحوّلها لقيمة التعداد لنترجمها ونلوّنها،
// وإن ظهر اسم غير معروف نعرضه كما هو بدل إخفائه.

export function TaskStatusBadge({ statusName }: { statusName: string }) {
  const { t } = useTranslation()
  const status = statusFromName(statusName)
  return (
    <Badge
      variant={status ? STATUS_BADGE[status] : 'neutral'}
      dot
      className="min-h-5 px-2 py-0 text-[10px] leading-4"
    >
      {status ? t(`tasks.status.${status}`) : statusName}
    </Badge>
  )
}
