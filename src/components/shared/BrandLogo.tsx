import { Image, useComputedColorScheme } from '@mantine/core'
import logoLightSvg from '@/assets/logo-light.svg'
import logoDarkSvg from '@/assets/logo-dark.svg'

export interface BrandLogoProps {
  h?: number | string
  alt?: string
  className?: string
}

export function BrandLogo({
  h = 32,
  alt = 'SQB HUST',
  className,
}: Readonly<BrandLogoProps>) {
  const colorScheme = useComputedColorScheme('light', {
    getInitialValueInEffect: true,
  })

  return (
    <Image
      src={colorScheme === 'dark' ? logoDarkSvg : logoLightSvg}
      alt={alt}
      h={h}
      w="auto"
      fit="contain"
      decoding="async"
      className={className}
    />
  )
}
