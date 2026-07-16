import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Button,
  Card,
  ChipGroup,
  Input,
  Modal,
  ProgressBar,
  Select,
  Slider,
  Stepper,
  Switch,
  Tag,
  ThemeToggle,
  useToast,
} from '@/components'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`section-${title}`} className="mb-12">
      <h2 id={`section-${title}`} className="mb-4 text-xl font-semibold text-text">
        {title}
      </h2>
      {children}
    </section>
  )
}

const SWATCHES = [
  'bg',
  'surface',
  'surface-secondary',
  'text',
  'text-muted',
  'primary',
  'primary-hover',
  'accent',
  'success',
  'warning',
  'danger',
  'border',
  'divider',
  'focus',
] as const

const CUISINE_OPTIONS = [
  { value: 'nigerian', label: 'Nigerian' },
  { value: 'italian', label: 'Italian' },
  { value: 'indian', label: 'Indian' },
  { value: 'mexican', label: 'Mexican' },
]

/** Compact cluster reused for the forced light/dark side-by-side preview. */
function PreviewCluster() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button>Primary</Button>
        <Button variant="accent">Accent</Button>
        <Button variant="ghost">Ghost</Button>
      </div>
      <Card className="p-4">
        <p className="font-semibold text-text">Jollof Rice</p>
        <p className="mt-1 text-sm text-text-muted">West African classic · 45 min</p>
        <div className="mt-3 flex gap-2">
          <Tag tone="success">Budget fit</Tag>
          <Tag tone="warning">High sodium</Tag>
        </div>
      </Card>
      <ProgressBar label="Daily calories" value={68} />
    </div>
  )
}

export function KitchenSinkPage() {
  const toast = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [cuisines, setCuisines] = useState<string[]>(['nigerian'])
  const [servings, setServings] = useState(2)
  const [prepTime, setPrepTime] = useState(30)
  const [snacks, setSnacks] = useState(false)

  return (
    <main className="mx-auto max-w-4xl p-6 sm:p-8">
      <header className="mb-12 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Design system</h1>
          <p className="mt-1 text-text-muted">
            Every Foodizo primitive, driven by the semantic tokens.{' '}
            <Link to="/" className="font-medium text-primary underline">
              Back home
            </Link>
          </p>
        </div>
        <ThemeToggle />
      </header>

      <Section title="Tokens">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SWATCHES.map((name) => (
            <div key={name} className="overflow-hidden rounded-md border border-border">
              <div className="h-10" style={{ background: `var(--${name})` }} />
              <p className="bg-surface px-3 py-2 text-sm text-text">--{name}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="accent">Accent CTA</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <Button loading>Loading</Button>
        </div>
      </Section>

      <Section title="Card">
        <Card className="max-w-sm">
          <h3 className="text-lg font-semibold text-text">Egusi Soup</h3>
          <p className="mt-1 text-sm text-text-muted">
            Rich melon-seed soup with leafy greens. 520 kcal per serving.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Tag>Neutral</Tag>
            <Tag tone="primary">Dinner</Tag>
            <Tag tone="accent">Popular</Tag>
            <Tag tone="success">In budget</Tag>
            <Tag tone="warning">Contains nuts</Tag>
            <Tag tone="danger">Allergen</Tag>
          </div>
        </Card>
      </Section>

      <Section title="Form controls">
        <div className="grid gap-6 sm:grid-cols-2">
          <Input label="Name" placeholder="e.g. Amara" hint="Shown on your plan." />
          <Input
            label="Monthly budget"
            placeholder="50,000"
            error="Enter a number greater than 0."
            defaultValue="abc"
          />
          <Input label="Age" placeholder="28" successMessage="Looks good." defaultValue="28" />
          <Input label="Disabled" placeholder="Unavailable" disabled />
          <Select label="Goal" hint="Drives your calorie target.">
            <option>General health</option>
            <option>Weight loss</option>
            <option>Weight gain</option>
            <option>Muscle & fitness</option>
          </Select>
          <Stepper label="Servings" value={servings} onChange={setServings} min={1} max={12} />
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <ChipGroup
            legend="Cuisines"
            options={CUISINE_OPTIONS}
            value={cuisines}
            onChange={setCuisines}
          />
          <div className="flex flex-col gap-6">
            <Slider
              label="Max prep time"
              value={prepTime}
              onChange={setPrepTime}
              min={10}
              max={120}
              step={5}
              format={(v) => `${v} min`}
            />
            <Switch label="Include snacks" checked={snacks} onChange={setSnacks} />
          </div>
        </div>
      </Section>

      <Section title="Progress">
        <div className="flex flex-col gap-4">
          <ProgressBar label="Calories vs target" value={72} />
          <ProgressBar label="Budget used" value={45} tone="success" />
          <ProgressBar label="Sodium" value={88} tone="warning" />
          <ProgressBar label="Over budget" value={100} tone="danger" />
        </div>
      </Section>

      <Section title="Overlays & feedback">
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setModalOpen(true)}>Open modal</Button>
          <Button
            variant="ghost"
            onClick={() => toast({ tone: 'success', title: 'Plan saved', description: 'Your week is ready.' })}
          >
            Success toast
          </Button>
          <Button
            variant="ghost"
            onClick={() => toast({ tone: 'error', title: 'Something went wrong', description: 'Please try again.' })}
          >
            Error toast
          </Button>
          <Button variant="ghost" onClick={() => toast({ title: 'Heads up', description: 'Snacks are off.' })}>
            Info toast
          </Button>
        </div>
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Regenerate this week?"
          footer={
            <>
              <Button variant="ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setModalOpen(false)
                  toast({ tone: 'success', title: 'Plan regenerated' })
                }}
              >
                Regenerate
              </Button>
            </>
          }
        >
          Locked meals will be kept. Everything else gets fresh suggestions that fit your goals.
        </Modal>
      </Section>

      <Section title="Both themes, side by side">
        <p className="mb-4 text-sm text-text-muted">
          Forced previews via the token cascade — independent of the toggle above.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="light rounded-lg border border-border bg-bg p-6">
            <p className="mb-4 text-sm font-semibold text-text-muted">Light</p>
            <PreviewCluster />
          </div>
          <div className="dark rounded-lg border border-border bg-bg p-6">
            <p className="mb-4 text-sm font-semibold text-text-muted">Dark</p>
            <PreviewCluster />
          </div>
        </div>
      </Section>
    </main>
  )
}
