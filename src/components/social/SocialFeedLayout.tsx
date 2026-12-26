import type { ReactNode } from 'react'
import { Box } from '@mantine/core'
import classes from './social.module.css'

interface SocialFeedLayoutProps {
  leftSidebar: ReactNode
  centerFeed: ReactNode
  rightSidebar: ReactNode
}

export function SocialFeedLayout({
  leftSidebar,
  centerFeed,
  rightSidebar,
}: Readonly<SocialFeedLayoutProps>) {
  return (
    <Box className={classes.feedContainer}>
      <Box className={classes.feedLayout}>
        <Box component="aside" className={classes.feedSidebarLeft}>
          {leftSidebar}
        </Box>

        <Box component="section" className={classes.feedCenter}>
          {centerFeed}
        </Box>

        <Box component="aside" className={classes.feedSidebarRight}>
          {rightSidebar}
        </Box>
      </Box>
    </Box>
  )
}
