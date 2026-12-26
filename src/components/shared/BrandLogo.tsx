import { Image } from '@mantine/core'
import logoPng from '@/assets/logo.png'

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
  return (
    <Image
      src={logoPng}
      alt={alt}
      h={h}
      w="auto"
      fit="contain"
      decoding="async"
      className={className}
    />
  )
}
