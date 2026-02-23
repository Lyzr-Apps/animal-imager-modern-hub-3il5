'use client'
/* eslint-disable @next/next/no-img-element */

import React, { useState, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { IoMdPaw } from 'react-icons/io'
import { FiImage, FiZap, FiGrid, FiX, FiChevronDown, FiChevronUp, FiDownload, FiInfo } from 'react-icons/fi'

// ---------- Constants ----------
const AGENT_ID = '699c656e600ae54fea781df4'

// ---------- Types ----------
interface GalleryItem {
  id: string
  animalName: string
  description: string
  style: string
  imageUrl: string
  timestamp: number
}

// ---------- Sample Data ----------
const SAMPLE_GALLERY: GalleryItem[] = [
  {
    id: 'sample-1',
    animalName: 'Arctic Fox',
    description: 'A fluffy Arctic fox with pristine white fur, sitting gracefully on a snowy tundra under the Northern Lights with vivid green and purple auroras dancing across the sky.',
    style: 'Illustrated / Cartoon',
    imageUrl: 'https://placehold.co/512x512/F97316/FFF?text=Arctic+Fox',
    timestamp: 1700000000000,
  },
  {
    id: 'sample-2',
    animalName: 'Red Panda',
    description: 'An adorable red panda perched on a bamboo branch in a lush green forest, with sunlight filtering through the leaves creating dappled patterns.',
    style: 'Watercolor',
    imageUrl: 'https://placehold.co/512x512/DC2626/FFF?text=Red+Panda',
    timestamp: 1700000100000,
  },
  {
    id: 'sample-3',
    animalName: 'Blue Whale',
    description: 'A majestic blue whale gliding through crystal-clear deep ocean waters, surrounded by shimmering bioluminescent jellyfish and coral formations.',
    style: 'Digital Art',
    imageUrl: 'https://placehold.co/512x512/2563EB/FFF?text=Blue+Whale',
    timestamp: 1700000200000,
  },
  {
    id: 'sample-4',
    animalName: 'Golden Eagle',
    description: 'A powerful golden eagle soaring through a dramatic sunset sky with its wings fully spread, mountain peaks visible far below.',
    style: 'Oil Painting',
    imageUrl: 'https://placehold.co/512x512/D97706/FFF?text=Golden+Eagle',
    timestamp: 1700000300000,
  },
  {
    id: 'sample-5',
    animalName: 'Snow Leopard',
    description: 'A stealthy snow leopard with thick spotted fur traversing a rocky Himalayan ridge during a light snowfall, its piercing blue eyes alert.',
    style: 'Photorealistic',
    imageUrl: 'https://placehold.co/512x512/6B7280/FFF?text=Snow+Leopard',
    timestamp: 1700000400000,
  },
]

// ---------- Markdown Renderer ----------
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ---------- Error Boundary ----------
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------- Sub-Components ----------

function StickyHeader({ sampleMode, onSampleToggle }: { sampleMode: boolean; onSampleToggle: (v: boolean) => void }) {
  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-[16px] bg-white/75 border-b border-white/[0.18] shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10">
            <IoMdPaw className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            AnimalSnap
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground font-medium cursor-pointer select-none">
            Sample Data
          </Label>
          <Switch
            id="sample-toggle"
            checked={sampleMode}
            onCheckedChange={onSampleToggle}
          />
        </div>
      </div>
    </header>
  )
}

function HeroInputSection({
  inputValue,
  styleHint,
  loading,
  showStyleHint,
  onInputChange,
  onStyleHintChange,
  onToggleStyleHint,
  onGenerate,
}: {
  inputValue: string
  styleHint: string
  loading: boolean
  showStyleHint: boolean
  onInputChange: (v: string) => void
  onStyleHintChange: (v: string) => void
  onToggleStyleHint: () => void
  onGenerate: () => void
}) {
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        onGenerate()
      }
    },
    [onGenerate]
  )

  return (
    <section className="w-full max-w-2xl mx-auto pt-12 pb-8 px-4 sm:px-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground mb-3 leading-tight">
          Generate Animal Art
        </h2>
        <p className="text-muted-foreground text-base leading-relaxed max-w-lg mx-auto">
          Type any animal name and watch AI bring it to life as a unique, illustrated image.
        </p>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Input
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type any animal... (e.g., Red Panda, Snow Leopard)"
            disabled={loading}
            className="h-14 text-lg pl-5 pr-5 rounded-2xl bg-white/80 backdrop-blur-sm border-border/60 shadow-sm focus:shadow-md transition-shadow placeholder:text-muted-foreground/60"
          />
        </div>

        <button
          type="button"
          onClick={onToggleStyleHint}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-1"
        >
          {showStyleHint ? (
            <FiChevronUp className="w-3.5 h-3.5" />
          ) : (
            <FiChevronDown className="w-3.5 h-3.5" />
          )}
          Style hints (optional)
        </button>

        {showStyleHint && (
          <Textarea
            value={styleHint}
            onChange={(e) => onStyleHintChange(e.target.value)}
            placeholder="Describe a style... (e.g., watercolor, pixel art, cyberpunk neon)"
            disabled={loading}
            rows={2}
            className="rounded-xl bg-white/80 backdrop-blur-sm border-border/60 shadow-sm resize-none text-sm placeholder:text-muted-foreground/60"
          />
        )}

        <Button
          onClick={onGenerate}
          disabled={loading || !inputValue.trim()}
          className="w-full h-12 text-base font-medium rounded-2xl shadow-md hover:shadow-lg transition-all duration-300"
        >
          {loading ? (
            <>
              <Spinner className="mr-2 h-5 w-5" />
              Generating...
            </>
          ) : (
            <>
              <FiZap className="mr-2 h-5 w-5" />
              Generate Image
            </>
          )}
        </Button>
      </div>
    </section>
  )
}

function OutputDisplay({
  currentImage,
  loading,
  error,
  onDismissError,
}: {
  currentImage: GalleryItem | null
  loading: boolean
  error: string | null
  onDismissError: () => void
}) {
  return (
    <section className="w-full max-w-2xl mx-auto px-4 sm:px-6 pb-8">
      {error && (
        <div className="mb-4 p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex items-start gap-3">
          <FiInfo className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-destructive font-medium">{error}</p>
          </div>
          <button
            onClick={onDismissError}
            className="text-destructive/60 hover:text-destructive transition-colors"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading && (
        <Card className="overflow-hidden rounded-2xl backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="p-6 space-y-4">
            <Skeleton className="w-full aspect-square rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </CardContent>
        </Card>
      )}

      {!loading && !currentImage && !error && (
        <Card className="overflow-hidden rounded-2xl backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="py-16 flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 rounded-full bg-muted/60 flex items-center justify-center mb-5">
              <FiImage className="w-9 h-9 text-muted-foreground/50" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1.5 tracking-tight">
              Your animal awaits!
            </h3>
            <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
              Enter an animal name above and click Generate to create a unique illustrated image.
            </p>
          </CardContent>
        </Card>
      )}

      {!loading && currentImage && (
        <Card className="overflow-hidden rounded-2xl backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-lg">
          <CardContent className="p-0">
            <div className="relative w-full">
              <img
                src={currentImage.imageUrl}
                alt={currentImage.animalName}
                className="w-full object-cover rounded-t-2xl"
                loading="eager"
              />
            </div>
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xl font-semibold tracking-tight text-foreground">
                  {currentImage.animalName}
                </h3>
                {currentImage.style && (
                  <Badge variant="secondary" className="text-xs shrink-0">
                    {currentImage.style}
                  </Badge>
                )}
              </div>
              {currentImage.description && (
                <div className="text-sm text-muted-foreground leading-relaxed">
                  {renderMarkdown(currentImage.description)}
                </div>
              )}
              {currentImage.imageUrl && (
                <a
                  href={currentImage.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
                >
                  <FiDownload className="w-3.5 h-3.5" />
                  Open full image
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </section>
  )
}

function GallerySection({
  gallery,
  onItemClick,
}: {
  gallery: GalleryItem[]
  onItemClick: (item: GalleryItem) => void
}) {
  if (!Array.isArray(gallery) || gallery.length === 0) return null

  return (
    <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-12">
      <Separator className="mb-8" />
      <div className="flex items-center gap-2.5 mb-6">
        <FiGrid className="w-5 h-5 text-primary" />
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Gallery
        </h2>
        <Badge variant="outline" className="text-xs ml-1">
          {gallery.length}
        </Badge>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {gallery.map((item) => (
          <button
            key={item.id}
            onClick={() => onItemClick(item)}
            className="group relative overflow-hidden rounded-xl backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-sm hover:shadow-md hover:scale-[1.02] transition-all duration-300 text-left focus:outline-none focus:ring-2 focus:ring-primary/40 focus:ring-offset-2"
          >
            <div className="aspect-square overflow-hidden rounded-t-xl">
              <img
                src={item.imageUrl}
                alt={item.animalName}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
            </div>
            <div className="p-3">
              <p className="text-sm font-medium text-foreground truncate tracking-tight">
                {item.animalName}
              </p>
              {item.style && (
                <p className="text-xs text-muted-foreground mt-0.5 truncate">
                  {item.style}
                </p>
              )}
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}

function LightboxDialog({
  item,
  open,
  onOpenChange,
}: {
  item: GalleryItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  if (!item) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl w-[95vw] max-h-[90vh] overflow-y-auto rounded-2xl p-0 bg-white/95 backdrop-blur-xl border border-white/20">
        <DialogHeader className="sr-only">
          <DialogTitle>{item.animalName}</DialogTitle>
          <DialogDescription>Generated animal image details</DialogDescription>
        </DialogHeader>
        <div className="w-full">
          <img
            src={item.imageUrl}
            alt={item.animalName}
            className="w-full object-contain rounded-t-2xl"
          />
        </div>
        <div className="p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-2xl font-bold tracking-tight text-foreground">
              {item.animalName}
            </h3>
            {item.style && (
              <Badge variant="secondary" className="text-xs shrink-0">
                {item.style}
              </Badge>
            )}
          </div>
          {item.description && (
            <div className="text-sm text-muted-foreground leading-relaxed">
              {renderMarkdown(item.description)}
            </div>
          )}
          <div className="flex items-center gap-3 pt-2">
            {item.imageUrl && (
              <a
                href={item.imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
              >
                <FiDownload className="w-3.5 h-3.5" />
                Open full image
              </a>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function AgentInfoSection({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-8">
      <Card className="rounded-2xl backdrop-blur-[16px] bg-white/60 border border-white/[0.18] shadow-sm">
        <CardContent className="py-4 px-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div
                  className={cn(
                    'w-2 h-2 rounded-full',
                    activeAgentId === AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'
                  )}
                />
                <span className="text-xs font-medium text-foreground">Animal Image Agent</span>
              </div>
              <span className="text-xs text-muted-foreground">
                AI-powered animal image generation
              </span>
            </div>
            <Badge
              variant={activeAgentId === AGENT_ID ? 'default' : 'outline'}
              className="text-[10px] px-2 py-0.5"
            >
              {activeAgentId === AGENT_ID ? 'Active' : 'Ready'}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </section>
  )
}

// ---------- Main Page ----------

export default function Page() {
  const [inputValue, setInputValue] = useState('')
  const [styleHint, setStyleHint] = useState('')
  const [showStyleHint, setShowStyleHint] = useState(false)
  const [loading, setLoading] = useState(false)
  const [currentImage, setCurrentImage] = useState<GalleryItem | null>(null)
  const [gallery, setGallery] = useState<GalleryItem[]>([])
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sampleMode, setSampleMode] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Ref for unique IDs without Date.now() in render
  const idCounterRef = useRef(0)

  const handleSampleToggle = useCallback((checked: boolean) => {
    setSampleMode(checked)
    if (checked) {
      setCurrentImage(SAMPLE_GALLERY[0])
      setGallery(SAMPLE_GALLERY)
      setInputValue('Snow Leopard')
      setStyleHint('Watercolor style with mountain backdrop')
      setShowStyleHint(true)
    } else {
      setCurrentImage(null)
      setGallery([])
      setInputValue('')
      setStyleHint('')
      setShowStyleHint(false)
    }
    setError(null)
  }, [])

  const handleGenerate = useCallback(async () => {
    if (!inputValue.trim() || loading) return
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const message = styleHint.trim()
      ? `Generate an illustrated/cartoon-style image of: ${inputValue.trim()}. Style hints: ${styleHint.trim()}`
      : `Generate an illustrated/cartoon-style image of: ${inputValue.trim()}`

    try {
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        const animalName = result?.response?.result?.animal_name || inputValue.trim()
        const description = result?.response?.result?.description || ''
        const style = result?.response?.result?.style || ''

        const files = Array.isArray(result?.module_outputs?.artifact_files)
          ? result.module_outputs!.artifact_files
          : []
        const imageUrl = files.length > 0 ? (files[0]?.file_url || '') : ''

        if (imageUrl) {
          idCounterRef.current += 1
          const newItem: GalleryItem = {
            id: `gen-${idCounterRef.current}-${Date.now()}`,
            animalName,
            description,
            style,
            imageUrl,
            timestamp: Date.now(),
          }
          setCurrentImage(newItem)
          setGallery((prev) => [newItem, ...prev])
          setInputValue('')
          setStyleHint('')
        } else {
          setError('No image was generated. Please try again.')
        }
      } else {
        setError(result?.error || 'Failed to generate image. Please try again.')
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [inputValue, styleHint, loading])

  const handleGalleryClick = useCallback((item: GalleryItem) => {
    setSelectedItem(item)
    setDialogOpen(true)
  }, [])

  const handleDialogClose = useCallback((open: boolean) => {
    setDialogOpen(open)
    if (!open) {
      setSelectedItem(null)
    }
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen text-foreground">
        <StickyHeader sampleMode={sampleMode} onSampleToggle={handleSampleToggle} />

        <main className="flex flex-col items-center">
          <HeroInputSection
            inputValue={inputValue}
            styleHint={styleHint}
            loading={loading}
            showStyleHint={showStyleHint}
            onInputChange={(v) => setInputValue(v)}
            onStyleHintChange={(v) => setStyleHint(v)}
            onToggleStyleHint={() => setShowStyleHint((prev) => !prev)}
            onGenerate={handleGenerate}
          />

          <OutputDisplay
            currentImage={currentImage}
            loading={loading}
            error={error}
            onDismissError={() => setError(null)}
          />

          <GallerySection gallery={gallery} onItemClick={handleGalleryClick} />

          <AgentInfoSection activeAgentId={activeAgentId} />
        </main>

        <LightboxDialog
          item={selectedItem}
          open={dialogOpen}
          onOpenChange={handleDialogClose}
        />
      </div>
    </ErrorBoundary>
  )
}
