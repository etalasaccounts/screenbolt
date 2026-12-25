import { createFileRoute } from '@tanstack/react-router'

import { AddWebsite } from '#/features/website-feedback/team/websites/add-website.tsx'

export const Route = createFileRoute('/d/feedback/websites/add')({ component: AddWebsite })
