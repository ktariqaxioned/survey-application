import { Button } from '@payloadcms/ui'

// Payload's separate admin layout uses its own component library and theme.
export function MicrosoftAdminLogin() {
  return (
    <Button
      el="anchor"
      url="/api/auth/microsoft?next=/admin"
      buttonStyle="secondary"
      size="large"
      margin
    >
      Sign in with Microsoft
    </Button>
  )
}
