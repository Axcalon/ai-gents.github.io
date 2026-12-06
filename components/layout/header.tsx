import * as React from 'react'

import {
  Box,
  BoxProps,
  Container,
  Flex,
  useColorModeValue,
} from '@chakra-ui/react'
import Navigation from './navigation'
import { Logo } from './logo'
import { useScroll } from 'framer-motion'

export interface HeaderProps extends Omit<BoxProps, 'children'> {}

export const Header = (props: HeaderProps) => {
  const ref = React.useRef<HTMLHeadingElement>(null)
  const [scrolledPastHeader, setScrolledPastHeader] = React.useState(false)

  const { scrollY } = useScroll()
  React.useEffect(() => {
    return scrollY.on('change', (y) => {
      const height = ref.current?.getBoundingClientRect().height ?? 0
      setScrolledPastHeader(y > height)
    })
  }, [scrollY])

  const bg = useColorModeValue('whiteAlpha.700', 'rgba(29, 32, 37, 0.7)')

  return (
    <Box
      ref={ref}
      as="header"
      top="0"
      w="full"
      position="fixed"
      backdropFilter="blur(5px)"
      zIndex="sticky"
      borderColor="whiteAlpha.100"
      transitionProperty="common"
      transitionDuration="normal"
      bg={scrolledPastHeader ? bg : ''}
      boxShadow={scrolledPastHeader ? 'md' : ''}
      borderBottomWidth={scrolledPastHeader ? '1px' : ''}
      {...props}
    >
      <Container maxW="container.2xl" px="8" py="4">
        <Flex width="full" align="center" justify="space-between">
          <Logo
            onClick={(e) => {
              if (window.location.pathname === '/') {
                e.preventDefault()

                window.scrollTo({
                  top: 0,
                  behavior: 'smooth',
                })
              }
            }}
          />
          <Navigation />
        </Flex>
      </Container>
    </Box>
  )
}
