import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { SearchInput } from '@/components/ui/forms'
import { ButtonLink } from '@/components/ui/actions'
import { useDebounceValue } from '@/hooks/useDebounce'
import { useInfiniteSearchQuery, type SearchType } from '@/hooks/queries/useSocialListsQuery'
import type { SearchResultItemDto } from '@/types'

function destination({ user, post, question, subject, session }: SearchResultItemDto) {
  if (user?.user_id) return [user.full_name, `/profile/${user.user_id}`]
  if (post?.post_id) return [post.content || post.author_name, `/posts/${post.post_id}`]
  if (question?.question_id)
    return [question.content, `/student/questions/${question.question_id}/analytics`]
  if (subject?.subject_id) return [subject.subject_name, `/student/practice?subjectId=${subject.subject_id}`]
  if (session?.session_id) return [session.title, `/student/practice/${session.session_id}`]
  return []
}

function Suggestions({ keyword, type, close }: Readonly<{
  keyword: string
  type: SearchType
  close: () => void
}>) {
  const { t } = useTranslation()
  const query = useInfiniteSearchQuery(keyword, type)
  const links = (query.data?.pages[0]?.items ?? []).map(destination)
    .filter(([label, path]) => label && path).slice(0, 5)
  if (!links.length) return null
  return (
    <nav aria-label={t('common.suggestions')}
      className="absolute top-full left-0 z-30 mt-1 w-full sm:min-w-80 rounded-xl border border-line-subtle bg-surface-card p-2 shadow-lg">
      {links.map(([label, path]) => (
        <ButtonLink key={path} to={path!} variant="ghost" onClick={close}
          className="flex min-h-11 w-full justify-start gap-2 px-2 text-sm text-fg-primary">
          <Search size={16} className="shrink-0 text-action-accent" />
          <strong className="truncate font-medium">{label}</strong>
        </ButtonLink>
      ))}
    </nav>
  )
}

export function SuggestedSearch({ value, onChange, label, type = 'ALL' }: Readonly<{
  value: string
  onChange: (value: string) => void
  label: string
  type?: SearchType
}>) {
  const [open, setOpen] = useState(false)
  const term = value.trim()
  const keyword = useDebounceValue(term, 300)
  return (
    <section className="relative min-w-0 flex-1"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDownCapture={(event) => {
        if (event.key === 'Escape' || (event.key === 'Enter' && event.target instanceof HTMLInputElement)) setOpen(false)
      }}>
      <SearchInput value={value} autoComplete="off" aria-label={label} placeholder={label}
        onFocus={() => setOpen(true)}
        onChange={(next) => {
          setOpen(true)
          onChange(next)
        }}
      />
      {open && keyword === term && keyword.length >= 2 && (
        <Suggestions keyword={keyword} type={type} close={() => setOpen(false)} />
      )}
    </section>
  )
}
