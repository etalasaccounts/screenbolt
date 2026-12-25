import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import didNotLoad from '#/shared/ui/art/did-not-load.svg'
import nothingFound from '#/shared/ui/art/nothing-found.svg'
import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { RecordIcon, UploadIcon } from '#/shared/ui/icons.tsx'
import { Message } from '#/shared/ui/message.tsx'
import { UploadButton } from '../upload/upload-button.tsx'
import { useUploads } from '../upload/upload-provider.tsx'
import { EmptyLibrary } from './empty-library.tsx'
import { groupVideos } from './group-videos.ts'
import { LibrarySkeleton } from './library-skeleton.tsx'
import { SearchField } from './search-field.tsx'
import { TimeSavedLine } from './time-saved.tsx'
import { UploadCard } from './upload-card.tsx'
import { useVideos } from './use-videos.ts'
import { VideoCard } from './video-card.tsx'

interface LibraryProps {
  viewerId: string
  search: string
  onSearch: (search: string) => void
  onRecord: () => void
  /** Set when the person made as many videos as the plan allows. More than allowed is what stays of a paid plan. */
  full: { used: number; allowed: number } | null
}

export function Library({ viewerId, search, onSearch, onRecord, full }: LibraryProps) {
  const { data, isPending, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useVideos(search)
  const { uploads } = useUploads()

  const videos = data?.pages.flatMap((page) => page.videos) ?? []
  const [firstPage] = data?.pages ?? []
  const isFull = full !== null

  if (firstPage?.total === 0 && uploads.length === 0 && !isFull) {
    return <EmptyLibrary onRecord={onRecord} />
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-5 gap-y-4">
        <div>
          <h1 className="serif-title text-[44px] md:text-[46px]">
            Your <em>videos</em>
          </h1>
          {firstPage && !search && <TimeSavedLine timeSaved={firstPage.timeSaved} />}
        </div>
        <div className="flex flex-wrap gap-2 max-md:w-full">
          <SearchField value={search} onSearch={onSearch} />
          <UploadButton disabled={isFull} className="max-md:hidden">
            <UploadIcon />
            Upload
          </UploadButton>
          <Button tone="cobalt" disabled={isFull} onClick={onRecord} className="max-md:hidden">
            <RecordIcon />
            Record
          </Button>
        </div>
      </header>

      {full && <FullNotice {...full} />}
      {isPending && <LibrarySkeleton />}
      {isError && (
        <Message
          art={didNotLoad}
          title={
            <>
              Your videos <em>didn’t load</em>
            </>
          }
          text="They’re safe. This is on our side, or your internet."
        >
          <Button tone="cobalt" size="lg" onClick={() => void refetch()}>
            Try again
          </Button>
        </Message>
      )}
      {data && search && videos.length === 0 && (
        <Message
          art={nothingFound}
          title={
            <>
              Nothing called <em>“{search}”</em>
            </>
          }
          text="Try a shorter word. We look at titles and names."
        >
          <Button size="lg" onClick={() => onSearch('')}>
            Show all videos
          </Button>
        </Message>
      )}

      {uploads.length > 0 && (
        <Grid>
          {uploads.map((upload) => (
            <UploadCard key={upload.id} upload={upload} />
          ))}
        </Grid>
      )}

      {isFull && !search ? (
        <Group title="Least watched first">
          {videos
            .filter((video) => video.user.id === viewerId)
            .sort((a, b) => a.views - b.views)
            .map((video) => (
              <VideoCard key={video.id} video={video} isOwner isMakingRoom />
            ))}
        </Group>
      ) : (
        groupVideos(videos, new Date()).map((group) => (
          <Group key={group.title} title={group.title}>
            {group.videos.map((video) => (
              <VideoCard key={video.id} video={video} isOwner={video.user.id === viewerId} />
            ))}
          </Group>
        ))
      )}

      {hasNextPage && (
        <div className="mt-10 flex justify-center">
          <Button size="lg" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
            Show older videos
          </Button>
        </div>
      )}

      {!isFull && (
        <div className="fixed inset-x-0 bottom-0 bg-linear-to-t from-white from-40% px-4 pt-11 pb-[22px] md:hidden">
          <Button tone="cobalt" size="xl" onClick={onRecord} className="w-full">
            <RecordIcon />
            Record
          </Button>
        </div>
      )}
    </>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="text-ash ml-1 text-base leading-[1.3]">{title}</h2>
      <Grid>{children}</Grid>
    </section>
  )
}

function Grid({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(290px,100%),1fr))] gap-x-[18px] gap-y-[30px]">
      {children}
    </div>
  )
}

function FullNotice({ used, allowed }: { used: number; allowed: number }) {
  const hadPaidPlan = used > allowed
  return (
    <div className="bg-sky mt-7 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[28px] py-[22px] pr-[22px] pl-[26px]">
      <p className="flex-[1_1_300px] text-xl leading-[1.35]">
        {hadPaidPlan ? 'Everything is still here' : `All ${allowed} free videos are used`}
        <span className="mt-0.5 block text-base">
          {hadPaidPlan
            ? `All ${used} videos play. To record again, get below ${allowed} or go back to Premium.`
            : 'Everything here still plays. New ones need room.'}
        </span>
      </p>
      <Link to="/d/settings/billing" className={buttonStyle({ tone: 'cobalt', size: 'lg' })}>
        Go Premium
      </Link>
    </div>
  )
}
