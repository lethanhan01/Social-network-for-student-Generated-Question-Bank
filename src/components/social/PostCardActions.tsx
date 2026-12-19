import { useTranslation } from 'react-i18next'
import { ThumbsUp, Heart, Smile, MessageSquare, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/actions'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/overlay'

interface PostCardActionsProps {
  disabled?: boolean
  localReacted: boolean
  onReact: (type: 'LIKE' | 'LOVE' | 'WOW') => void
  onToggleComments: () => void
  onShare: () => void
}

export function PostCardActions({
  disabled,
  localReacted,
  onReact,
  onToggleComments,
  onShare,
}: Readonly<PostCardActionsProps>) {
  const { t } = useTranslation()

  return (
    /* rogym-convention-exempt: NO_NONSEMANTIC_TAGS [Inline action buttons group] */
    <div className="grid grid-cols-3 border-t border-line-subtle pt-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            disabled={disabled}
            variant="ghost"
            size="sm"
            className={`w-full justify-center gap-1 px-1 text-sm font-semibold text-fg-secondary min-h-11 ${
              localReacted ? 'text-action-accent bg-action-accent-soft font-bold' : 'text-fg-primary'
            }`}
            aria-pressed={localReacted}
            leftIcon={<ThumbsUp size={20} strokeWidth={2.25} fill={localReacted ? 'currentColor' : 'none'} />}
          >
            {/* rogym-convention-exempt: NO_NONSEMANTIC_TAGS [Responsive label hidden on narrow mobile] */}
            <span className="truncate">
              {localReacted ? t('reaction.reacted') : t('reaction.like')}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="flex items-center gap-1 p-1 bg-surface border-line-subtle shadow-card rounded-full"
        >
          <DropdownMenuItem
            onClick={() => onReact('LIKE')}
            className="min-h-11 min-w-11 justify-center rounded-full hover:bg-surface-elevated"
            aria-label="Thích"
          >
            <ThumbsUp size={18} className="text-action-accent" />
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onReact('LOVE')}
            className="min-h-11 min-w-11 justify-center rounded-full hover:bg-surface-elevated"
            aria-label="Yêu thích"
          >
            <Heart size={18} className="text-tone-danger" />
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onReact('WOW')}
            className="min-h-11 min-w-11 justify-center rounded-full hover:bg-surface-elevated"
            aria-label="Bất ngờ"
          >
            <Smile size={18} className="text-tone-warning" />
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Button
        variant="ghost"
        size="sm"
        onClick={onToggleComments}
        className="w-full justify-center gap-1 px-1 text-sm font-semibold text-fg-secondary min-h-11"
        leftIcon={<MessageSquare size={19} />}
      >
        {/* rogym-convention-exempt: NO_NONSEMANTIC_TAGS [Responsive label hidden on narrow mobile] */}
        <span className="truncate">{t('post.comment')}</span>
      </Button>

      <Button
        variant="ghost"
        size="sm"
        onClick={onShare}
        className="w-full justify-center gap-1 px-1 text-sm font-semibold text-fg-secondary min-h-11"
        leftIcon={<Share2 size={19} />}
      >
        {/* rogym-convention-exempt: NO_NONSEMANTIC_TAGS [Responsive label hidden on narrow mobile] */}
        <span className="truncate">{t('post.share')}</span>
      </Button>
    </div>
  )
}
