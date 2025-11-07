# Database Migration Tool - Design Guidelines

## Design Approach

**Selected Approach:** Design System - Linear/GitHub-inspired developer tool aesthetic

**Rationale:** As a technical utility for database management, this tool prioritizes clarity, information density, and functional efficiency over visual flair. Drawing inspiration from Linear's clean developer aesthetics combined with GitHub's diff visualization patterns.

**Core Principles:**
- Information clarity over decoration
- Predictable, consistent patterns for developer workflows
- Clear visual hierarchy for critical actions vs. safe operations
- Immediate status feedback and error visibility

## Typography System

**Font Family:** Inter (Google Fonts) for optimal screen readability
- Headings: 600 weight (semibold)
- Body: 400 weight (regular)
- Code/Technical: 'JetBrains Mono' (monospace) for SQL and schema displays

**Scale:**
- Page Title: text-2xl
- Section Headers: text-lg font-semibold
- Card Titles: text-base font-semibold
- Body Text: text-sm
- Code Blocks: text-xs (monospace)
- Labels/Meta: text-xs

## Layout System

**Spacing Units:** Tailwind 4, 6, 8, 12 for consistent rhythm
- Component padding: p-6
- Section gaps: space-y-6
- Card spacing: p-4
- Form fields: space-y-4
- Button spacing: px-4 py-2

**Container Structure:**
- Max width: max-w-7xl mx-auto
- Two-column dashboard: 320px fixed sidebar + flexible main area
- Single column for focused workflows (migration preview)

## Core Components

### Navigation/Sidebar
- Fixed left sidebar (w-80)
- Sections: Connections, Compare Schema, Migrations, History, Settings
- Active state indicator with left border accent
- Connection status badges at top

### Connection Manager Cards
- Split layout: Local Server (left) | Live Server (right)
- Connection form fields with monospace font for technical values
- Status indicator dots (connected/disconnected)
- Test connection button with inline loading state
- Collapsible credential sections for security

### Schema Comparison View
- GitHub-style diff table
- Three columns: Table Name | Local Structure | Live Structure
- Row highlighting for additions (subtle treatment), modifications (medium treatment), deletions (strong treatment)
- Expandable rows showing column-level details
- Sticky header for long schema lists
- Action checkboxes for selective sync

### Migration Preview Panel
- Full-width modal/drawer overlay
- SQL preview with syntax highlighting (readonly code block)
- Affected tables count badge
- Clear warnings for destructive operations
- Two-action footer: Cancel (secondary) + Execute Migration (primary, requires confirmation)

### Migration History Timeline
- Vertical timeline with connection lines
- Each entry shows: timestamp, user, affected tables count, success/failure badge
- Expandable for SQL details
- Rollback button for reversible migrations (disabled state for non-reversible)

### Data Transfer Section
- Separate card below schema sync
- Table selection checkboxes with row count indicators
- Transfer direction visual (Local → Live with arrow icon)
- Warning callout for data overwrite implications
- Preview mode toggle before actual transfer

## Form Patterns

**Input Fields:**
- Label above input (text-sm font-medium)
- Input: rounded border, p-3, focus:ring treatment
- Helper text below in muted style
- Error states with inline icon + message

**Buttons:**
- Primary: Filled, rounded, font-medium
- Secondary: Bordered, rounded
- Danger: Filled with distinct treatment for destructive actions
- Icon buttons for actions like refresh, expand, copy SQL

## Status & Feedback

**Connection Status:**
- Dot indicator + label (Connected/Disconnected/Connecting)
- Timestamp of last successful connection
- Error messages in expandable alert below connection form

**Progress Indicators:**
- Linear progress bar for migration execution
- Spinner for connection testing
- Success/error toasts (top-right, auto-dismiss)

**Confirmation Dialogs:**
- Modal with clear title explaining action
- Bulleted list of what will change
- Two buttons: Cancel (left, secondary) + Confirm (right, danger for destructive)

## Tables & Data Display

**Schema Tables:**
- Compact row height for information density
- Alternating row treatment for readability
- Monospace font for table/column names
- Icons for data types (text, number, date, etc.)
- Sortable headers with click affordance

**Code Blocks:**
- Dark treatment for SQL display
- Syntax highlighting with muted tones
- Copy button in top-right corner
- Line numbers for reference
- Horizontal scroll for long lines

## Dashboard Layout

**Main View Structure:**
1. Top bar: Page title + primary action (e.g., "New Migration")
2. Connection status cards (side-by-side)
3. Quick actions section with icon buttons
4. Main content area based on selected sidebar item
5. No hero section - immediate functional content

**Responsive Behavior:**
- Desktop: Sidebar + main content
- Tablet/Mobile: Collapsible sidebar, stacked connection cards, full-width tables with horizontal scroll

## Images

**No hero images needed** - This is a functional dashboard tool.

**Icon Usage:** Heroicons (outline style) via CDN for:
- Database icons for connections
- Check/X for status
- Arrow for sync direction  
- Clock for history
- Code for SQL preview
- Alert triangle for warnings